// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig } from "@native/logic/framework";
import {Constant,isEmptyObj,isNotEmptyObj,usePlatformStore} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { computed, nextTick, onMounted, ref, watch, watchEffect } from "vue";
import { buildRoleScriptQuery, getRoleScriptRows, ROLE_SCRIPT_DATASET_ID, } from "@native/logic/system/role/roleOptions";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const dataService = useDataService();
const platformStore = usePlatformStore();
const condition = ref({});
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const clientConfig = ref({
    attrs: { placeholder: "请选择客户端" },
    options: [],
    clearable: true,
});
watchEffect(() => {
    const clientObj = platformStore.getApplication?.client;
    const list = [];
    Object.keys(clientObj).forEach((key) => {
        list.push({
            label: key,
            value: key,
        });
    });
    clientConfig.value.options = list;
});
const conditionFC = ref(FormConfig.fromRows([
    {
        formItems: [
            {
                id: "menuId",
                model: "menuId",
                type: "ZZInput",
                attrs: {
                    label: "菜单编号",
                    clearable: true,
                },
            },
            {
                id: "menuName",
                model: "menuName",
                type: "ZZInput",
                attrs: {
                    label: "菜单名称",
                    clearable: true,
                },
            },
        ],
    },
]));
const client = ref("");
const menuTree = ref([]);
const forceExpandAll = ref(true);
function handleMenuExpandChange() {
    // 后续权限勾选只更新数据，保留用户当前的菜单展开状态
    forceExpandAll.value = false;
}
const datasetId = "permission.list";
const roleDatasetId = ROLE_SCRIPT_DATASET_ID;
const roles = ref([]);
const selectedRole = ref("");
async function search() {
    if (!condition.value.roleId || !condition.value.client) {
        return;
    }
    const res = await dataService
        .button(Constant.BtnSearch)
        .invoke({
        [datasetId]: {
            ...condition.value,
            applicationId: applicationId.value,
            tenantId: tenantId.value,
        },
    });
    const permissionResult = Array.isArray(res) ? res : res?.[datasetId] ?? res;
    const permissionRows = Array.isArray(permissionResult)
        ? permissionResult
        : permissionResult?.datas ?? permissionResult?.data;
    // 完整查询后恢复默认全展开，并确保表格先接收到展开配置
    forceExpandAll.value = true;
    await nextTick();
    menuTree.value = Array.isArray(permissionRows) ? permissionRows : [];
}
const searchRoles = async () => {
    if (!tenantId.value || !applicationId.value) {
        return;
    }
    const res = await dataService.button("oper001").invoke(//Constant.BtnSearch
    buildRoleScriptQuery({
        applicationId: applicationId.value,
        tenantId: tenantId.value,
        requireConfig: Constant.RequireDataConfig,
    }));
    if (res) {
        roles.value = getRoleScriptRows(res[roleDatasetId] ?? res);
    }
};
const clientChangeHandler = async (event) => {
    condition.value.client = event;
    search();
};
const roleChangeHandler = async (event) => {
    condition.value.roleId = event;
    search();
};
const modifyDatasetId = "permission.modify";
const permissionChangeHander = async (event, row, btn) => {
    dataService
        .button(Constant.BtnModify)
        .invoke({
        [modifyDatasetId]: {
            id: btn?.id,
            buttonId: btn?.buttonId,
            btns: row.btns,
            menuId: row.menuId,
            tenantId: tenantId.value,
            applicationId: applicationId.value,
            checked: event,
            client: client.value,
            roleId: selectedRole.value,
        },
    })
        .then(() => {
        if (isEmptyObj(btn)) {
            row.btns.forEach((btn) => {
                btn.checked = event;
            });
        }
        else {
            if (row.btns.some((btn) => !btn.checked)) {
                row.checkedAll = false;
            }
            else {
                row.checkedAll = true;
            }
        }
    }, (err) => {
        console.log(err);
        if (isNotEmptyObj(btn)) {
            btn.checked = !event;
        }
        else {
            row.checkedAll = !event;
        }
    });
};
watch(() => `${applicationId.value}${tenantId.value}`, () => {
    searchRoles();
    search();
}, { immediate: true });
onMounted(() => {
    // searchRoles()
    //search()
});
return {dataService,platformStore,condition,applicationId,tenantId,clientConfig,conditionFC,client,menuTree,forceExpandAll,handleMenuExpandChange,datasetId,roleDatasetId,roles,selectedRole,search,searchRoles,clientChangeHandler,roleChangeHandler,modifyDatasetId,permissionChangeHander};
}
