// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, watch } from "vue";
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const reason = ref(''), people = ref([]);
watch(() => props.open, open => {
    if (open) {
        reason.value = '';
        people.value = [];
    }
});
function submit() {
    if (props.busy)
        return;
    if (!reason.value.trim()) {
        ElMessage.warning('请填写原因');
        return;
    }
    emit('submit', { response: props.type, reason: reason.value.trim(), recommendedInterviewerIds: props.type === 'recommend' ? people.value : [] });
}
return {props,emit,reason,people,submit};
}
