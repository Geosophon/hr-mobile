// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const screens = computed(() => (props.records || []).filter(row => row.kind === 'screen'));
const active = computed(() => ['pending', 'running', 'retry_wait'].includes(screens.value[0]?.state));
const labels = { pending: '等待初筛', running: '初筛进行中', retry_wait: '等待重试', succeeded: '初筛已完成，待人工复核', needs_review: '报告需核验', failed: '初筛未完成', blocked: '初筛待配置', unknown: '初筛结果待核查', cancelled: '初筛已取消' };
const decisions = { pass: '审核通过', reject: '审核未通过', review: '继续核验' };
return {props,emit,screens,active,labels,decisions};
}
