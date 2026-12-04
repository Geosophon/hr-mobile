// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, watch } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const open = ref(!!props.defaultOpen);
watch(() => props.defaultOpen, value => {
    if (value)
        open.value = true;
});
return {props,open};
}
