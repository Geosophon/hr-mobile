// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref } from "vue";
import { fieldSeeds, resumeFields } from "@native/domain/resumeData";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const active = ref(['baseInfo', 'jobIntent', 'education']);
const fields = computed(() => resumeFields(props.modelValue));
const labels = { name: '姓名', gender: '性别', phone: '电话', education: '学历', school: '学校', major: '专业', experience: '工作经验', targetJob: '目标岗位', location: '意向地点', salaryMin: '薪资下限', salaryMax: '薪资上限' };
function seed(key) { return key === 'jobIntent' ? { ...fieldSeeds.jobIntent, salaryMin: fields.value.salaryMin, salaryMax: fields.value.salaryMax } : fieldSeeds[key]; }
const display = (value) => value == null || value === '' ? '未提供' : Array.isArray(value) ? value.join('、') : String(value);
function change(key, value) { emit('update:modelValue', { ...props.modelValue, [key]: value }); }
return {props,emit,active,fields,labels,seed,display,change};
}
