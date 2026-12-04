// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, onBeforeUnmount } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const service = useDataService('offerList'), open = ref(false), busy = ref(false), error = ref(''), selected = ref();
const labels = { confirmed: '已预约', completed: '已完成', cancelled: '已取消', replaced: '已改期', proposed: '待确认', expired: '已过期', no_show: '未参加' };
let requestId = 0;
function stamp(value) {
    if (!value)
        return '—';
    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function score(record) { return record.score == null ? '未评分' : (Number(record.score) / 10).toFixed(1) + ' / 10分'; }
async function inspect(record) {
    const current = ++requestId;
    selected.value = undefined;
    error.value = '';
    open.value = true;
    busy.value = true;
    try {
        const res = await service.button('detail').query({ 'offer.interviewRecord': { id: props.offerId, appointmentId: record.id } });
        const value = dataset(res, 'offer.interviewRecord');
        if (current === requestId)
            selected.value = value?.data ?? value;
    }
    catch (e) {
        if (current === requestId)
            error.value = e instanceof Error ? e.message : '面试记录读取失败';
    }
    finally {
        if (current === requestId)
            busy.value = false;
    }
}
function close() { ++requestId; busy.value = false; selected.value = undefined; error.value = ''; }
onBeforeUnmount(close);
return {props,service,open,busy,error,selected,labels,requestId,stamp,score,inspect,close};
}
