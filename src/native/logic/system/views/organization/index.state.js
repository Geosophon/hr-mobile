// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { useZZButton } from "@native/logic/framework";
import {OpEnum,useMenuStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, nextTick, onActivated, reactive, ref } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const TREE_DATASET_ID = "organization.tree";
const MEMBER_DATASET_ID = "organization.members";
const SAVE_DATASET_ID = "organization.save";
const MOVE_DATASET_ID = "organization.move";
const STATUS_DATASET_ID = "organization.toggleStatus";
const REMOVE_DATASET_ID = "organization.remove";
const dataService = useDataService();
const buttonUse = useZZButton();
const menuStore = useMenuStore();
const message = useMessage();
const treeRef = ref();
const tree = ref([]);
const members = ref([]);
const selectedId = ref("");
const loading = ref(false);
const saving = ref(false);
const form = reactive({
    id: "",
    name: "",
    code: "",
    leaderUserId: "",
    remark: "",
});
function resultRows(result, key) {
    const raw = result?.[key];
    if (Array.isArray(raw))
        return raw;
    if (Array.isArray(raw?.data))
        return raw.data;
    if (Array.isArray(raw?.datas))
        return raw.datas;
    return [];
}
function flatten(nodes) {
    return nodes.flatMap((node) => [node, ...flatten(node.children ?? [])]);
}
const selectedNode = computed(() => flatten(tree.value).find((item) => item.id === selectedId.value));
function collectIds(node) {
    const ids = new Set();
    if (!node)
        return ids;
    flatten([node]).forEach((item) => ids.add(item.id));
    return ids;
}
const visibleMembers = computed(() => {
    if (selectedNode.value?.root)
        return members.value;
    const organizationIds = collectIds(selectedNode.value);
    return members.value.filter((item) => item.organizationId ? organizationIds.has(item.organizationId) : false);
});
const leaderOptions = computed(() => members.value.map((item) => ({
    label: `${item.name}（${item.code}）`,
    value: item.id,
})));
function selectNode(node) {
    selectedId.value = node.id;
    Object.assign(form, {
        id: node.id,
        name: node.name,
        code: node.code,
        leaderUserId: node.leaderUserId ?? "",
        remark: node.remark ?? "",
    });
    nextTick(() => treeRef.value?.setCurrentKey(node.id));
}
async function load(preferredId = selectedId.value) {
    loading.value = true;
    try {
        const result = await dataService.query({
            [TREE_DATASET_ID]: {},
            [MEMBER_DATASET_ID]: {},
        });
        tree.value = resultRows(result, TREE_DATASET_ID);
        members.value = resultRows(result, MEMBER_DATASET_ID);
        const nodes = flatten(tree.value);
        const target = nodes.find((item) => item.id === preferredId) ?? nodes[0];
        if (target)
            selectNode(target);
    }
    finally {
        loading.value = false;
    }
}
async function addChild() {
    const parent = selectedNode.value;
    if (!parent)
        return;
    const beforeIds = new Set(flatten(tree.value).map((item) => item.id));
    const result = await dataService.button("increase").invoke({
        [SAVE_DATASET_ID]: { parentId: parent.id },
    });
    const newTree = resultRows(result, SAVE_DATASET_ID);
    const created = flatten(newTree).find((item) => !beforeIds.has(item.id));
    await load(created?.id);
    message.success("下级部门新增成功");
}
async function addSibling() {
    const current = selectedNode.value;
    if (!current?.parentId)
        return;
    const beforeIds = new Set(flatten(tree.value).map((item) => item.id));
    const result = await dataService.button("increase").invoke({
        [SAVE_DATASET_ID]: {
            parentId: current.parentId,
            afterId: current.id,
        },
    });
    const newTree = resultRows(result, SAVE_DATASET_ID);
    const created = flatten(newTree).find((item) => !beforeIds.has(item.id));
    await load(created?.id);
    message.success("平级部门新增成功");
}
async function save() {
    if (!form.name.trim()) {
        message.warning("部门名称不能为空");
        return;
    }
    if (!form.code.trim()) {
        message.warning("部门编码不能为空");
        return;
    }
    saving.value = true;
    try {
        await dataService.button("modify").invoke({
            [SAVE_DATASET_ID]: { ...form },
        });
        await load(form.id);
        message.success("部门信息保存成功");
    }
    finally {
        saving.value = false;
    }
}
async function toggleStatus() {
    const current = selectedNode.value;
    if (!current)
        return;
    await dataService.button("modify").invoke({
        [STATUS_DATASET_ID]: { id: current.id },
    });
    await load(current.id);
    message.success(current.status === 1 ? "部门已停用" : "部门已启用");
}
async function remove() {
    const current = selectedNode.value;
    if (!current || current.root)
        return;
    await message.confirm(`确定删除部门“${current.name}”吗？`, "删除部门", "确定", "取消");
    const parentId = current.parentId;
    await dataService.button("remove").invoke({
        [REMOVE_DATASET_ID]: { id: current.id },
    });
    await load(parentId);
    message.success("部门删除成功");
}
function allowDrag(node) {
    return !node.data.root;
}
function allowDrop(draggingNode, dropNode, type) {
    if (dropNode.data.root && type !== "inner")
        return false;
    const descendants = collectIds(draggingNode.data);
    return !descendants.has(dropNode.data.id);
}
async function nodeDrop(draggingNode, dropNode, dropType) {
    const movingId = draggingNode.data.id;
    try {
        await dataService.button("modify").invoke({
            [MOVE_DATASET_ID]: {
                id: movingId,
                targetId: dropNode.data.id,
                dropType,
            },
        });
        await load(movingId);
        message.success("组织层级已更新");
    }
    catch (error) {
        await load(movingId);
        throw error;
    }
}
function editMember(member) {
    const menus = Object.values((menuStore.getMenuMap() ?? {}));
    const targetMenu = menus.find((item) => item.component === "userIncrease");
    const targetRoute = targetMenu
        ? menuStore.getRouterMap(targetMenu.routerName)
        : undefined;
    const openMenuPath = targetRoute?.path ?? targetMenu?.routerPath;
    if (!targetMenu?.menuId || !openMenuPath) {
        message.error("未找到修改用户页面，请检查菜单配置");
        return;
    }
    buttonUse.processOpen({
        buttonId: "modify",
        event: "modify",
        title: "修改用户",
        openType: 1,
        openMenuId: targetMenu.menuId,
        openMenuPath,
        op: OpEnum.Update,
    }, member);
}
onActivated(() => load());
return {TREE_DATASET_ID,MEMBER_DATASET_ID,SAVE_DATASET_ID,MOVE_DATASET_ID,STATUS_DATASET_ID,REMOVE_DATASET_ID,dataService,buttonUse,menuStore,message,treeRef,tree,members,selectedId,loading,saving,form,resultRows,flatten,selectedNode,collectIds,visibleMembers,leaderOptions,selectNode,load,addChild,addSibling,save,toggleStatus,remove,allowDrag,allowDrop,nodeDrop,editMember};
}
