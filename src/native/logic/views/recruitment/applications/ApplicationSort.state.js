// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref } from "vue";
export function useBusinessState(__props={},__emit=()=>{}) {
const emit = __emit;
const fields = [
    ['title', '投递职位'], ['candidateName', '候选人'], ['state', '阶段'],
    ['screenState', '初筛状态'], ['screenScore', '初筛得分'], ['revision', '修订'], ['foundTime', '投递时间'],
    ['gender', '性别'], ['phone', '电话'], ['education', '学历'], ['school', '学校'], ['major', '专业'],
    ['experience', '工作经验'], ['targetJob', '目标岗位'], ['location', '意向地点'],
    ['salaryMin', '薪资下限'], ['salaryMax', '薪资上限'], ['sourceType', '来源'], ['bindingCode', '绑定码']
];
const sorts = ref(Array.from({ length: 3 }, () => ({ field: '', direction: 'asc' })));
function changed() { emit('change', sorts.value.filter(sort => sort.field).map(sort => ({ ...sort }))); }
function reset() {
    sorts.value = Array.from({ length: 3 }, () => ({ field: '', direction: 'asc' }));
    changed();
}
return {emit,fields,sorts,changed,reset};
}
