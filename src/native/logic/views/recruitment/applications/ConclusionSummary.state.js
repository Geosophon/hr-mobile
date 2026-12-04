// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { conclusionSummary } from "./conclusionSummary";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const links = computed(() => conclusionSummary(props.detail));
return {props,emit,links};
}
