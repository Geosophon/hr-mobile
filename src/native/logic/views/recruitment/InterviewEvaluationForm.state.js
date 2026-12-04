// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref } from "vue";
import { applyGeneratedEvaluation } from "./evaluationAI";
import { parseEvaluationDetails } from "./evaluationTemplate";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const generating = ref(false);
function generationBusy(value) { generating.value = value; emit('generating', value); }
function applyEvaluation(value) { emit('update:modelValue', applyGeneratedEvaluation(props.modelValue, value)); }
const details = computed(() => parseEvaluationDetails(props.modelValue.evaluationDetails));
function update(key, value) { emit('update:modelValue', { ...props.modelValue, [key]: value }); }
function updateDetail(key, value) { update('evaluationDetails', { ...details.value, [key]: value }); }
function updateSalary(key, value) { update('evaluationDetails', { ...details.value, [key]: value, suggestedSalary: '' }); }
function stamp(raw) {
    if (!raw)
        return '—';
    const date = new Date(String(raw));
    return isNaN(date.getTime()) ? String(raw) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
const identity = [{ key: 'candidateName', label: '应聘人姓名', max: 200 }, { key: 'gender', label: '性别', max: 40 }, { key: 'age', label: '年龄', max: 40 }, { key: 'jobTitle', label: '应聘职位', max: 200 }, { key: 'workYears', label: '工作年限', max: 200 }];
return {props,emit,generating,generationBusy,applyEvaluation,details,update,updateDetail,updateSalary,stamp,identity};
}
