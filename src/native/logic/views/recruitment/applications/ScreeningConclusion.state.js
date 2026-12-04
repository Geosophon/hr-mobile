// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const latest = computed(() => props.records?.find(record => record.kind === 'screen'));
const report = computed(() => latest.value?.report);
const states = { pending: '等待初筛', running: '初筛进行中', retry_wait: '等待重试', succeeded: '初筛已完成，待人工复核', needs_review: '报告需核验', failed: '初筛未完成', blocked: '初筛待配置', unknown: '初筛结果待核查', cancelled: '初筛已取消' };
const recommendations = { recommend_pass: '建议通过', recommend_review: '建议人工核验', insufficient: '信息不足' };
return {props,latest,report,states,recommendations};
}
