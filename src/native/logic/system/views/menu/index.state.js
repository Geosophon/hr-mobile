// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig } from "@native/logic/framework";
import {Constant,isNotEmptyArr,OpEnum,resolveDataset,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onMounted, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const message = useMessage();
const dataService = useDataService();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const conditionFC = ref({ fetchType: 1 });
const condition = ref({});
const selectdRows = ref([]);
const dataset = ref();
const page = ref({ page: 1 });
const tableConfig = ref({
    // 表格配置
    columns: [],
});
const datasetId = 'menu.list';
const defaultProps = {
    children: 'children',
    label: 'label',
};
const treeData = ref([]);
const treeRef = ref();
const checkedKeys = ref([]);
const search = async () => {
    // 查询
    const res = await dataService.query({
        [datasetId]: {
            // parentMenuId: ['system', 'platform'],
            ...page.value,
            ...condition.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            requireConfig: Constant.RequireAllConfig,
        },
    });
    dataset.value = resolveDataset(res, datasetId);
    conditionFC.value = FormConfig.fromRows(dataset.value.conditionFormConfig);
    tableConfig.value.columns = dataset.value.columns ?? [];
};
const searchTree = async () => {
    const datasetId = 'menu.findMenuTree'; // 数据集ID
    const res = await dataService.button('remove').invoke({
        [datasetId]: {
            ...page.value,
            ...condition.value,
            applicationId: applicationId.value,
            requireConfig: Constant.RequireAllConfig,
        },
    });
    if (res) {
        const menuTree = Array.isArray(res) ? res : res[datasetId];
        treeData.value = [
            {
                label: '根节点',
                value: 'root',
                menuId: 'root',
                children: menuTree,
            },
        ];
    }
    else {
        treeData.value = [];
    }
};
const handleCheckChange = (currentNode, isChecked) => {
    const treeInstance = treeRef.value;
    if (!treeInstance || !isChecked)
        return;
    const key = currentNode.menuId ?? currentNode.value;
    treeInstance.setCheckedKeys([key]);
    condition.value.menuId = '';
    condition.value.parentMenuId = '';
    if (key == 'root' || key == '') {
        search();
        return;
    }
    if (isNotEmptyArr(currentNode.children)) {
        condition.value.parentMenuId = key;
    }
    else {
        condition.value.menuId = key;
    }
    search();
};
const onMenuSeqDblClick = (row) => {
    row.isEdit = true;
    row.menuSeqNew = row.menuSeq;
};
const onMenuSeqConfirm = async (row, isConfirm = false) => {
    if (isConfirm) {
        await modifyMenuSeq(row);
        message.success('序号修改成功');
        row.menuSeq = row.menuSeqNew;
    }
    row.isEdit = false;
};
const modifyMenuSeq = async (row) => {
    await dataService.button(Constant.BtnModify).modify({
        [datasetId]: {
            rows: [
                {
                    id: row.id,
                    menuSeq: row.menuSeqNew,
                },
            ],
        },
    });
};
const onRemove = async (event, row) => {
    const delRow = {
        id: row.id,
        menuId: row.menuId,
        [Constant.KeyRowOp]: OpEnum.Delete,
    };
    await dataService.button('remove').invoke({
        'menu.save': {
            row: delRow,
        },
    });
    message.success('删除成功');
    init();
};
const init = async () => {
    search();
    searchTree();
};
watch(() => applicationId.value, (newVal, oldVal) => {
    if (!oldVal || newVal === oldVal) {
        return;
    }
    init();
}, { immediate: true });
onMounted(() => {
    init();
});
return {message,dataService,platformStore,applicationId,conditionFC,condition,selectdRows,dataset,page,tableConfig,datasetId,defaultProps,treeData,treeRef,checkedKeys,search,searchTree,handleCheckChange,onMenuSeqDblClick,onMenuSeqConfirm,modifyMenuSeq,onRemove,init};
}
