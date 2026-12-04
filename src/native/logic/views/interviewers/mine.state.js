// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onMounted, onActivated, ref } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const timeRef = ref();
const service = useDataService('myAvailability'), form = ref(), busy = ref(false), error = ref(''), notice = ref('');
function value(res, key) { const d = dataset(res, key); return d?.data ?? d; }
async function load() {
    busy.value = true;
    error.value = '';
    notice.value = '';
    try {
        const result = value(await service.button('search').query({ 'interviewer.mine': {} }), 'interviewer.mine');
        form.value = result?.configured === false ? undefined : result;
        notice.value = result?.configured === false ? result.message : '';
    }
    catch (e) {
        form.value = undefined;
        error.value = e?.message || e?.msg || e?.response?.data?.msg || '面试设置读取失败，请刷新重试';
    }
    finally {
        busy.value = false;
    }
}
async function save() {
    if (!form.value || busy.value)
        return;
    if (timeRef.value?.validate() === false) {
        ElMessage.error('请先修正一般可面试时间设置');
        return;
    }
    busy.value = true;
    try {
        await service.button('save').exec({ 'interviewer.saveMine': { expectedRevision: form.value.revision, jobIds: form.value.jobIds, weeklyLimit: form.value.weeklyLimit, includedRounds: form.value.includedRounds, excludedRounds: form.value.excludedRounds, windows: form.value.windows, exceptions: form.value.exceptions } });
        await load();
        ElMessage.success('面试设置已保存');
    }
    catch (e) {
        ElMessage.error(e.message || '面试设置未保存');
    }
    finally {
        busy.value = false;
    }
}
onMounted(load);
onActivated(load);
return {timeRef,service,form,busy,error,notice,value,load,save};
}
