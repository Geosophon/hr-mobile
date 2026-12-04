// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { fieldLabels } from "@native/domain/resumeData";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const isArray = computed(() => Array.isArray(props.modelValue)), isObject = computed(() => !!props.modelValue && typeof props.modelValue === 'object' && !isArray.value);
const alias = { gender: ['sex'], phone: ['mobile', 'telephone'], targetJob: ['position', 'desiredPosition', 'jobTitle'], location: ['preferredLocation', 'locations', 'city'], school: ['university', 'institution'], degree: ['education', 'educationLevel', 'qualification'], salaryExpectation: ['expectedSalary', 'salary'] };
// Preserve displayed order as seeded fields are filled to avoid moving focused inputs.
const keys = computed((previous) => {
    const existing = Object.keys(props.modelValue || {});
    const available = [...new Set([...existing, ...Object.keys(props.seed || {}).filter(key => !alias[key]?.some(other => existing.includes(other)))])];
    const retained = (previous || []).filter(key => available.includes(key));
    return [...retained, ...available.filter(key => !retained.includes(key))];
});
function label(key) {
    if (key === 'name' && !props.path.startsWith('baseInfo'))
        return props.path.startsWith('projects') ? '项目名称' : props.path.startsWith('certificates') ? '证书／成果名称' : '名称';
    return fieldLabels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2');
}
function changeKey(key, value) { emit('update:modelValue', { ...props.modelValue, [key]: value }); }
function changeItem(i, value) { emit('update:modelValue', props.modelValue.map((item, n) => n === i ? value : item)); }
function add() { const value = props.itemSeed ?? (typeof props.modelValue[0] === 'object' ? {} : ''); emit('update:modelValue', [...props.modelValue, JSON.parse(JSON.stringify(value))]); }
function remove(i) { emit('update:modelValue', props.modelValue.filter((_, n) => n !== i)); }
function numeric(value) { const text = value.trim(); emit('update:modelValue', !text ? null : /^\d+(?:\.\d+)?$/.test(text) && Number.isFinite(Number(text)) ? Number(text) : text); }
const maxLength = computed(() => props.path === 'baseInfo.name' ? 80 : /^baseInfo\.(phone|mobile|telephone)$/.test(props.path) ? 40 : props.path === 'baseInfo.email' ? 200 : 6000);
return {props,emit,isArray,isObject,alias,keys,label,changeKey,changeItem,add,remove,numeric,maxLength};
}
