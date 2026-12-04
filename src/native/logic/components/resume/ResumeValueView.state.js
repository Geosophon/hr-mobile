// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed } from "vue";
import { fieldLabels } from "@native/domain/resumeData";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const items = computed(() => Array.isArray(props.modelValue) ? props.modelValue : null);
const entries = computed(() => props.modelValue !== null && typeof props.modelValue === 'object' && !Array.isArray(props.modelValue)
    ? Object.entries(props.modelValue) : null);
const simpleList = computed(() => items.value?.every(value => value === null || typeof value !== 'object'));
const text = computed(() => {
    const value = props.modelValue;
    if (value === null || typeof value === 'string' && !value.trim())
        return '未提供';
    if (typeof value === 'boolean')
        return value ? '是' : '否';
    return String(value);
});
function label(key) {
    if (key === 'name' && !props.path.startsWith('baseInfo')) {
        return props.path.startsWith('projects') ? '项目名称' : props.path.startsWith('certificates') ? '证书／成果名称' : '名称';
    }
    return fieldLabels[key] || key.replace(/([a-z])([A-Z])/g, '$1 $2');
}
return {props,items,entries,simpleList,text,label};
}
