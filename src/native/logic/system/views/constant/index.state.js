// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { FormConfig } from "@native/logic/framework";
import {Constant,pageInfo,resolveDataset,rows} from '@skzz/libs-base';
import {useDataService,useMessage} from '@native/services/client';
import { onActivated, onMounted, ref } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const message = useMessage();
const dataService = useDataService();
const condition = ref({});
const selectdRows = ref([]);
const dataset = ref({});
const tableConfig = ref({
    columns: [],
});
const conditionFC = ref({ fetchType: 1 });
const formFC = ref({});
const page = ref({ page: 1 });
const datasetId = 'constant.list';
const typeDatasetId = 'constant.type';
async function search(_, requireConfig = Constant.RequireDataConfig) {
    // 发起数据查询请求，合并分页信息和查询条件
    const res = await dataService.query({
        [datasetId]: {
            ...page.value,
            ...condition.value,
            requireConfig, // 是否需要配置信息，除了首次查询需要，后面都不需要, 63和undefind是需要所有，0是不需要
        },
        [typeDatasetId]: {
            requireConfig: Constant.RequireDataConfig,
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
        const types = rows(res, typeDatasetId) ?? [];
        conditionFC.value.modify({ id: 'type', options: types });
    }
    else {
        dataset.value.pageInfo = pageInfo(res, datasetId); // 分页
        dataset.value.datas = rows(res, datasetId); // 数据
    }
    /* const types = rows(res, typeDatasetId)?.map((item) => {
      return { value: item.type, label: item.type }
    }) */
    // conditionFC.value.modify({ id: 'type', options: types })
}
function controlEventHandler() {
    console.log(conditionFC.value);
}
async function onRemove(event, row) {
    // 调用数据服务删除按钮及相关数据，包括菜单按钮和菜单按钮操作数据
    const res = await dataService.button('remove').remove({
        [datasetId]: {
            rows: [{ id: row.id }],
        },
    });
    if (res) {
        message.success('删除成功');
        search();
    }
}
onMounted(() => {
    search(undefined, Constant.RequireAllConfig); // 首次查询需要配置
});
onActivated(() => {
    // 从新增、修改页返回列表时重新查询，保证列表展示最新常量数据
    search();
});
return {message,dataService,condition,selectdRows,dataset,tableConfig,conditionFC,formFC,page,datasetId,typeDatasetId,search,controlEventHandler,onRemove};
}
