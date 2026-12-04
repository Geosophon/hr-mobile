// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref } from "vue";
import { resumeFields } from "@native/domain/resumeData";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const open = ref(false);
const fields = computed(() => resumeFields(props.snapshot?.resumeData || {}));
const facts = computed(() => ({ 姓名: fields.value.name || props.snapshot?.profile?.name, 联系电话: fields.value.phone || props.snapshot?.profile?.phone, 学历: fields.value.education || props.snapshot?.profile?.education, 学校: fields.value.school || props.snapshot?.profile?.school, 专业: fields.value.major || props.snapshot?.profile?.major, 工作经验: fields.value.experience || props.snapshot?.profile?.experience }));
return {props,open,fields,facts};
}
