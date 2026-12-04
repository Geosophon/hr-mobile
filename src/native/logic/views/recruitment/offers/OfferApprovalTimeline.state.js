// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { approvalSteps } from "./approvalTimeline";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const steps = computed(() => approvalSteps(props.detail));
function stamp(value) {
    if (!value)
        return '';
    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
return {props,steps,stamp};
}
