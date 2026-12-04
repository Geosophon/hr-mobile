// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const stages = { screening_pending: '待初筛', screening_manual: '待初筛复核', closed: '已拒绝/关闭' };
const props = __props;
const changes = computed(() => (props.events || []).filter(event => event.eventType === 'recommended_job_selected').slice().reverse().map(event => {
    const payload = event.payload || {};
    const recommendation = (props.records || []).find(record => record.kind === 'recommend' && String(record.id) === String(payload.executionId));
    const selection = recommendation?.report?.selection || {};
    const data = { ...selection, ...payload };
    const title = (prefix) => {
        const id = data[`${prefix}Id`];
        const ranked = recommendation?.report?.rankings?.find((job) => String(job.jobId) === String(id));
        return data[`${prefix}Title`] || data[`${prefix}Snapshot`]?.title || ranked?.jobTitle || (id ? `职位（ID：${id}）` : '历史职位未记录');
    };
    return { event, data, previousTitle: title('previousJob'), jobTitle: title('job') };
}));
function stamp(value) {
    if (!value)
        return '时间未记录';
    const raw = String(value).replace(' ', 'T'), date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + 'Z');
    return isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'medium' }).format(date);
}
return {stages,props,changes,stamp};
}
