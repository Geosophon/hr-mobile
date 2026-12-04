// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onMounted, provide, ref } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { refreshBusinessKey } from "@native/logic/presentation";
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('privacyRequestList'), records = ref([]), busy = ref(false), error = ref(''), editor = ref(false), selected = ref(), state = ref('in_review'), response = ref('');
const types = { data_access: '查阅资料', erasure: '申请删除', consent_withdraw: '撤回授权' }, labels = { pending: '待处理', in_review: '处理中', responded: '已答复', declined: '已说明无法处理' };
async function load() {
    busy.value = true;
    error.value = '';
    try {
        const res = await service.button('search').query({ 'recruitment.privacyRequests': {} });
        const value = dataset(res, 'recruitment.privacyRequests');
        records.value = value?.data ?? value ?? [];
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '资料申请加载失败';
    }
    finally {
        busy.value = false;
    }
}
function edit(row) { selected.value = row; state.value = 'in_review'; response.value = row.response || ''; editor.value = true; }
async function save() {
    if (!selected.value)
        return;
    busy.value = true;
    try {
        await service.button('respondPrivacy').exec({ 'recruitment.respondPrivacy': { id: selected.value.id, expectedRevision: selected.value.revision, state: state.value, response: response.value } });
        editor.value = false;
        await load();
        ElMessage.success('处理答复已登记');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '答复保存失败');
    }
    finally {
        busy.value = false;
    }
}
onMounted(load);
provide(refreshBusinessKey, load);
return {service,records,busy,error,editor,selected,state,response,types,labels,load,edit,save};
}
