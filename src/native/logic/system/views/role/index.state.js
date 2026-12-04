// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {Constant,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onActivated, ref, watch } from "vue";
import { FormConfig } from "@native/logic/framework";
import { buildRoleRemovePayload, buildRoleStatusPayload, ROLE_REMOVE_BUTTON_ID, ROLE_STATUS_BUTTON_ID, } from "../../role/roleOptions.js";
import { ElMessageBox } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const message = useMessage();
const dataService = useDataService();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const conditionFC = ref(FormConfig.fromRows([
    {
        "formItems": [
            {
                "id": "roleId",
                "type": "ZZInput",
                "attrs": {
                    "label": "角色id",
                    "clearable": true,
                    "placeholder": "角色id"
                },
                "model": "roleId"
            },
            {
                "id": "roleName",
                "type": "ZZInput",
                "attrs": {
                    "label": "角色名称",
                    "clearable": true,
                    "placeholder": "角色名称"
                },
                "model": "roleName"
            }
        ]
    }
]));
const condition = ref({});
const selectdRows = ref([]);
const dataset = ref();
const page = ref({ page: 1, pageSize: 10 });
const tableConfig = ref({
    columns: [
        {
            "field": "id",
            "fixed": "left",
            "title": "ID",
            "width": 70,
            "visible": false,
            "resizable": true
        },
        {
            "field": "roleId",
            "title": "角色id",
            "sortable": true,
            "resizable": true,
            "show-overflow": "ellipsis"
        },
        {
            "field": "roleName",
            "title": "角色名称",
            "sortable": true,
            "resizable": true,
            "show-overflow": "ellipsis"
        },
        {
            "field": "tenantRoleId",
            "title": "关联表id",
            "visible": false,
            "sortable": true,
            "resizable": true,
            "show-overflow": "ellipsis"
        },
        {
            "field": "tenantId",
            "title": "租户Id",
            "visible": false,
            "sortable": true,
            "resizable": true,
            "show-overflow": "ellipsis"
        },
        {
            "field": "status",
            "title": "状态",
            "width": 150,
            "sortable": true
        }
    ]
});
const btnConfig = ref({
    "btns": [
        {
            "btn": {
                "buttonId": "detail"
            }
        },
        {
            "btn": {
                "buttonId": "modify"
            }
        },
        {
            "btn": {
                "buttonId": "remove"
            }
        }
    ]
});
const datasetId = "role.roleScript";
const search = async () => {
    // 设置按钮ID为search，避免使用之前的remove按钮ID
    dataService.button(Constant.BtnSearch);
    const res = await dataService.button('search').invoke({
        [datasetId]: {
            ...page.value,
            ...condition.value,
            page: page.value.page || 1,
            pageSize: page.value.pageSize || 10,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            tenantId: tenantId.value,
            requireConfig: Constant.RequireAllConfig
        }
    });
    // 解析数据和分页信息
    // 后端返回结构：{ code: 200, data: { data: [...], pagination: {...} } }
    if (res) {
        const roleData = res[datasetId] ? res[datasetId] : res;
        dataset.value = {
            datas: roleData?.data ?? [],
            pageInfo: roleData?.pagination ?? {},
            columns: tableConfig.value.columns,
            conditionFormConfig: conditionFC.value?.configs?.[0]?.formItems ?? [],
            formConfig: [],
            buttonConfig: btnConfig.value
        };
    }
};
const onRemove = async (event, row) => {
    // 校验是否为系统角色
    if (row.isSys === 1) {
        message.error("系统角色，不允许删除");
        return;
    }
    const res = await dataService.button(ROLE_REMOVE_BUTTON_ID).invoke(buildRoleRemovePayload({
        applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
        tenantId: tenantId.value,
        roleId: row.roleId
    }));
    if (res) {
        message.success("删除成功");
        search();
    }
};
const onStatusChange = async (row, status) => {
    await ElMessageBox.confirm(status === 1 ? '启用后原有数据权限引用将立即恢复，是否继续？' : '停用后该角色的数据权限将立即失效，是否继续？', '角色状态确认', { type: 'warning' });
    await dataService.button(ROLE_STATUS_BUTTON_ID).invoke(buildRoleStatusPayload({
        applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
        tenantId: tenantId.value,
        roleId: row.roleId,
        status
    }));
    message.success(status === 1 ? '角色已启用' : '角色已停用');
    search();
};
watch(() => `${applicationId.value}${tenantId.value}`, (newVal, oldVal) => {
    if (!newVal) {
        return;
    }
    search();
}, { immediate: true });
onActivated(() => {
    search();
});
return {message,dataService,platformStore,applicationId,tenantId,conditionFC,condition,selectdRows,dataset,page,tableConfig,btnConfig,datasetId,search,onRemove,onStatusChange};
}
