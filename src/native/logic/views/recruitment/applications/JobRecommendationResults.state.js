// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
function canSelect(record) { return props.selectable && record.state === 'succeeded' && String(record.sourceRevision) === String(props.revision) && record.report?.selection?.state !== 'applied'; }
const recommendations = computed(() => (props.records || []).filter(row => row.kind === 'recommend'));
const labels = { pending: '等待推荐', running: '正在比较职位', retry_wait: '等待重试', succeeded: '推荐已完成', blocked: '待配置', failed: '推荐未完成', unknown: '结果待核查', cancelled: '任务已取消' };
return {props,emit,canSelect,recommendations,labels};
}
