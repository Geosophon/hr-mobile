// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { evaluationFactors, evaluationRecommendations, evaluationSalaryText, parseEvaluationDetails } from "./evaluationTemplate";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const details = computed(() => parseEvaluationDetails(props.modelValue.evaluationDetails));
const recommendation = computed(() => props.modelValue.recommendation || props.modelValue.conclusion);
const conclusion = computed(() => props.modelValue.conclusionLabel || evaluationRecommendations.find(item => item.value === recommendation.value)?.label || { pass: '通过', hold: '历史建议：待议', review: '历史建议：复核' }[recommendation.value] || '未填写结论');
const tone = computed(() => ({ hire: 'positive', pass: 'positive', reject: 'negative', reserve: 'pending', hold: 'pending', review: 'pending' }[recommendation.value] || 'neutral'));
const score = computed(() => props.modelValue.score != null && Number.isFinite(Number(props.modelValue.score)) ? Number(props.modelValue.score).toFixed(1) : undefined);
const identity = computed(() => [
    { label: '应聘人', value: details.value.candidateName },
    { label: '应聘职位', value: details.value.jobTitle },
    { label: '性别', value: details.value.gender },
    { label: '年龄', value: details.value.age },
    { label: '工作年限', value: details.value.workYears },
].filter(item => present(item.value)));
const factors = computed(() => evaluationFactors.filter(item => present(details.value[item.key])));
const salary = computed(() => evaluationSalaryText(details.value));
const evaluator = computed(() => details.value.evaluatorName || props.modelValue.employeeName || props.modelValue.founderName);
function present(value) { return value != null && String(value).trim() !== ''; }
function stamp(value) {
    if (!value)
        return '';
    const raw = String(value).replace(' ', 'T'), date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + 'Z');
    return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
return {props,details,recommendation,conclusion,tone,score,identity,factors,salary,evaluator,present,stamp};
}
