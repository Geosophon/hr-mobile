// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const rows = computed(() => props.history?.datas || []);
return {props,emit,rows};
}
