// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig, useModal } from "@native/logic/framework";
import {Constant,fillNullValue,pageInfo,resolveDataset,rows,usePlatformStore} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { computed, onMounted, reactive, ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const message = useMessage();
const dataService = useDataService();
const modal = useModal();
const platformStore = usePlatformStore();
const condition = ref({});
const selectdRows = ref([]);
const dataset = ref({});
const tableConfig = ref({
    columns: [],
});
const applicationId = computed(() => platformStore.getApplication?.applicationId);
const conditionFC = ref({ fetchType: 1 });
const formFC = ref({});
const page = ref({ page: 1 });
const datasetId = 'button.list';
async function search(_, requireConfig = Constant.RequireDataConfig) {
    // 发起数据查询请求，合并分页信息和查询条件
    const res = await dataService.query({
        [datasetId]: {
            ...page.value,
            ...condition.value,
            applicationId: applicationId.value,
            requireConfig, // 是否需要配置信息，除了首次查询需要，后面都不需要, 63和undefind是需要所有，0是不需要
        },
    });
    if (requireConfig === Constant.RequireAllConfig || requireConfig === undefined) {
        // 解析响应数据并更新数据集
        dataset.value = resolveDataset(res, datasetId);
        // 表单配置
        conditionFC.value = FormConfig.fromRows(dataset.value.conditionFormConfig);
        formFC.value = FormConfig.fromRows(dataset.value.formConfig);
        // 更新表格列配置
        tableConfig.value.columns = dataset.value.columns ?? [];
    }
    else {
        dataset.value.pageInfo = pageInfo(res, datasetId); // 分页
        dataset.value.datas = rows(res, datasetId); // 数据
    }
}
const form = ref({});
const rules = reactive({
    buttonId: [{ required: true, message: '请输入按钮编号', trigger: 'change' }],
    buttonName: [{ required: true, message: '请输入按钮名称', trigger: 'change' }],
    buttonLabel: [{ required: true, message: '请输入按钮标签', trigger: 'change' }],
    buttonIdx: [{ required: true, message: '请输入按钮位置', trigger: 'change' }],
    buttonEvent: [{ required: true, message: '请输入按钮事件', trigger: 'change' }],
    applicationId: [{ required: true, message: '请输入所属应用', trigger: 'change' }],
});
function controlEventHandler(event, eventName, config) {
    // 处理change事件
    if (eventName === 'change') {
        // 处理是否提示按钮的显示隐藏逻辑
        if (config.id === 'buttonIsInfo') { // 是否提示
            if (event) {
                formFC.value?.show('buttonInfoTitle');
                formFC.value?.show('buttonInfo');
            }
            else {
                formFC.value?.hide('buttonInfoTitle');
                formFC.value?.hide('buttonInfo');
            }
        }
        // 处理系统标识的逻辑
        if (config.id === 'isSys') {
            form.value.applicationId = event ? undefined : 'sys:applicationId';
        }
    }
    // 处理input事件
    if (eventName === 'input') {
        // 当按钮ID输入时，同步更新按钮名称、标签和事件
        if (config.id === 'buttonId') {
            form.value.buttonName = form.value.buttonLabel = form.value.buttonEvent = event;
        }
    }
}
function onIncrease() {
    // 设置表单的默认值，包含系统ID和应用ID
    form.value = { id: 'sys:id', applicationId: 'sys:applicationId' };
}
function openModify(_, row) {
    form.value = row;
}
async function save(_, isModify) {
    // 根据操作类型调用不同的数据服务方法
    form.value.applicationId = applicationId.value;
    /* for (const k in form.value) {
      if (form.value[k] === "") {
        form.value[k] = 'NULL'
      }
    } */
    fillNullValue([form.value]);
    if (isModify) {
        await dataService.button('modify').modify({
            [datasetId]: {
                rows: [form.value],
            },
        });
        message.success('修改成功');
    }
    else {
        await dataService.button('increase').increase({
            [datasetId]: {
                rows: [form.value],
            },
        });
        message.success('新增成功');
    }
    modal.close(); // 一定在search之前关闭modal
    search();
}
function openDetail(_, row) {
    form.value = row;
}
async function onRemove(event, row) {
    // 调用数据服务删除按钮及相关数据，包括菜单按钮和菜单按钮操作数据
    const res = await dataService.button('remove').remove({
        [datasetId]: {
            rows: [{ id: row.id }],
        },
        'menuButton.removeByButtonId': {
            rows: [{ buttonId: row.buttonId }],
        },
        'menuButtonOp.removeByButtonId': {
            rows: [{ buttonId: row.buttonId }],
        },
    });
    if (res) {
        message.success('删除成功');
        search();
    }
}
function onRadioChange() {
    console.log('button', selectdRows.value);
}
watch(() => applicationId.value, () => {
    search(undefined, Constant.RequireAllConfig);
}, { immediate: true });
onMounted(() => {
    search(undefined, Constant.RequireAllConfig); // 首次查询需要配置
});
return {message,dataService,modal,platformStore,condition,selectdRows,dataset,tableConfig,applicationId,conditionFC,formFC,page,datasetId,search,form,rules,controlEventHandler,onIncrease,openModify,save,openDetail,onRemove,onRadioChange};
}
