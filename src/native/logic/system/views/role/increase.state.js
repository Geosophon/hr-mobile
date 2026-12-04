// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useZZButton } from "@native/logic/framework";
import {Constant,formConfig,OpEnum,resolveDataset,rows,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onMounted, reactive, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const buttonUse = useZZButton();
const button = buttonUse.getButton();
const dataService = useDataService();
const platformStore = usePlatformStore();
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const tenantId = computed(() => platformStore.getTenant?.tenantId);
const form = ref({});
const currentRow = ref({});
const formFC = ref({});
const title = ref('新增角色');
const op = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnIncrease ? OpEnum.Insert : buttonId === Constant.BtnModify ? OpEnum.Update : OpEnum.Select;
});
const isView = computed(() => {
    const buttonId = button?.buttonId;
    return buttonId === Constant.BtnDetail;
});
const formId = computed(() => {
    if (op.value === OpEnum.Insert || !currentRow.value?.id) {
        return -1;
    }
    return `${currentRow.value.id}:long`;
});
const datasetId = "role.list";
async function search() {
    const sourceRow = currentRow.value ?? {};
    const res = await dataService.query({
        [datasetId]: {
            id: formId.value,
            applicationId: applicationId.value ?? import.meta.env.VITE_APP_APPLICATION_ID,
            tenantId: tenantId.value,
            requireConfig: Constant.RequireDataConfig | Constant.RequireFormConfig,
        },
    });
    const queryRow = rows(res, datasetId)?.[0];
    if (op.value === OpEnum.Insert) {
        form.value = queryRow ?? {};
    }
    else {
        form.value = {
            ...sourceRow,
            ...(queryRow ?? {}),
            roleId: queryRow?.roleId ?? sourceRow.roleId,
            roleName: queryRow?.roleName ?? sourceRow.roleName,
        };
    }
    const formConfigs = formConfig(res, datasetId);
    formFC.value = FormConfig.fromRows(formConfigs);
    if (formId.value !== -1) {
        formFC.value.modify({ id: "roleId", attrs: { disabled: true } });
    }
}
const save = () => {
    if (op.value === OpEnum.Insert) {
        increase();
    }
    else {
        modify();
    }
};
const saveDatasetId = "role.save";
const increase = async () => {
    try {
        const res = await dataService.button(Constant.BtnIncrease).increase({
            [saveDatasetId]: {
                rows: [form.value],
            },
        });
        const result = resolveDataset(res, saveDatasetId).datas;
        if (result?.success === true) {
            useMessage().success('新增成功');
            buttonUse.toListPage();
        }
        else {
            useMessage().error('新增失败');
        }
    }
    catch (error) {
        useMessage().error(error?.message || '新增失败');
    }
};
const rules = reactive({
    roleId: [{ required: true, message: '角色Id不能为空', trigger: 'blur' }],
    roleName: [{ required: true, message: '角色名称不能为空', trigger: 'blur' }],
    applicationId: [{ required: true, message: '所属应用不能为空', trigger: 'blur' }],
});
const modify = async () => {
    try {
        const res = await dataService.button(Constant.BtnModify).modify({
            [saveDatasetId]: {
                rows: [form.value],
            },
        });
        const result = resolveDataset(res, saveDatasetId).datas;
        if (result?.success === true) {
            useMessage().success('修改成功');
            buttonUse.toListPage();
        }
        else {
            useMessage().error('修改失败');
        }
    }
    catch (error) {
        useMessage().error(error?.message || '修改失败');
    }
};
watch(() => `${applicationId.value}${tenantId.value}`, (newVal, oldVal) => {
    if (!oldVal || newVal === oldVal) {
        return;
    }
    buttonUse.toListPage();
}, { immediate: true });
const init = async () => {
    const row = buttonUse.getRow() ?? {};
    const curOp = buttonUse.getOp();
    currentRow.value = { ...row };
    if (curOp == OpEnum.Select) {
        form.value = { ...row };
        title.value = "查看角色";
    }
    else if (curOp == OpEnum.Update) {
        form.value = { ...row };
        title.value = "编辑角色";
    }
    else if (curOp == OpEnum.Insert) {
        form.value = {};
        currentRow.value = {};
        title.value = "新增角色";
    }
    await search();
};
onMounted(() => {
    init();
});
return {buttonUse,button,dataService,platformStore,applicationId,tenantId,form,currentRow,formFC,title,op,isView,formId,datasetId,search,save,saveDatasetId,increase,rules,modify,init};
}
