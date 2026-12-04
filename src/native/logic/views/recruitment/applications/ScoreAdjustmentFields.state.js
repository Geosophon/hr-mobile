// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';

export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
function update(patch) { emit('update:modelValue', { ...props.modelValue, ...patch }); }
export {};
return {props,emit,update};
}
