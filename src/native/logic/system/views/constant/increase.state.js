// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useZZButton } from "@native/logic/framework";
import {Constant,formConfig,rows} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onMounted, reactive, ref } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const buttonUtil = useZZButton();
const message = useMessage();
const dataService = useDataService();
const formFC = ref({});
const form = ref({});
const button = ref({});
const rules = reactive({
    type: [{ required: true, message: '请选择常量类型', trigger: 'change' }],
    label: [{ required: true, message: '请输入常量名称', trigger: 'change' }],
    value: [{ required: true, message: '请输入常量值', trigger: 'change' }],
});
const buttonLabel = computed(() => {
    return button.value.buttonId === Constant.BtnIncrease ? '保存并继续' : '保存';
});
const datasetId = 'constant.list';
const typeDatasetId = 'constant.type';
const parentDatasetId = 'constant.parent';
async function search() {
    const res = await dataService.query({
        [datasetId]: {
            id: `${form.value.id}:long`, // id值实际是数字，但是超过了js数值大小，所以转成字符串返回前端。作为参数时，需要标记，后端会根据标记转回数字
            requireConfig: Constant.RequireDataConfig | Constant.RequireFormConfig,
        },
        [typeDatasetId]: {
            requireConfig: Constant.RequireDataConfig,
        },
    });
    form.value = rows(res, datasetId)?.[0] ?? {};
    const formConfigs = formConfig(res, datasetId);
    formFC.value = FormConfig.fromRows(formConfigs);
    const types = rows(res, typeDatasetId)?.map((item) => {
        return { value: item.type, label: item.type };
    });
    formFC.value.modify({ id: 'type', options: types });
}
async function searchParent() {
    // 表单配置中已移除父级字段时，不再查询父级常量选项（sstde 已废弃父级，dac 保留时不受影响）
    if (!hasParentValueField()) {
        return;
    }
    if (!form.value.type) {
        message.warning('请选择类型');
    }
    const res = await dataService.query({
        [parentDatasetId]: {
            type: form.value.type,
            requireConfig: 0,
        },
    });
    const parents = rows(res, parentDatasetId) ?? [];
    modifyParent(parents);
}
function modifyParent(parents) {
    const options = parents.map((item) => {
        return {
            label: `${item.type}/${item.label}/${item.value}`,
            value: item.value,
        };
    });
    formFC.value.modify({ id: 'parentValue', options });
}
function hasParentValueField() {
    const configs = formFC.value?.configs;
    if (!configs) {
        return false;
    }
    return configs.some((group) => !group.divider && group.formItems?.some((item) => item.id === 'parentValue'));
}
function controlEventHandler(event, eventName, config) {
    // 处理change事件
    if (eventName === 'change') {
        if (config.id === 'type') { // 是否提示
            if (event) {
                searchParent();
            }
            else {
                modifyParent([]);
            }
        }
        // 处理系统标识的逻辑
        if (config.id === 'isSys') {
            form.value.applicationId = event ? Constant.DefaultApplicationId : 'sys:applicationId';
        }
    }
    // 处理input事件
    if (eventName === 'input') {
    }
}
async function save() {
    // 根据操作类型调用不同的数据服务方法
    if (button.value.buttonId === Constant.BtnModify) {
        await dataService.button(button.value.buttonId).modify({
            [datasetId]: {
                rows: [form.value],
            },
        });
        message.success('修改成功');
        buttonUtil.toListPage();
    }
    else {
        form.value.id = 'sys:id';
        await dataService.button(button.value.buttonId).increase({
            [datasetId]: {
                rows: [form.value],
            },
        });
        message.success('新增成功');
        form.value = { id: 0 };
        search();
    }
}
function backHandler() {
    buttonUtil.toListPage();
}
function init() {
    button.value = buttonUtil.getButton(); // 获取点击跳转的按钮信息
    const row = buttonUtil.getRow(); // 获取跳转的行数据，如果是新增，则为空
    if (row) {
        form.value = row;
    }
    else {
        form.value.id = 0;
    }
    search();
}
onMounted(() => {
    init();
});
return {buttonUtil,message,dataService,formFC,form,button,rules,buttonLabel,datasetId,typeDatasetId,parentDatasetId,search,searchParent,modifyParent,hasParentValueField,controlEventHandler,save,backHandler,init};
}
