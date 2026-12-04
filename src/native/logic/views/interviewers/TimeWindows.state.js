// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, toRaw, watch } from "vue";
import { expandWeeklyWindows, groupWeeklyWindows, weeklyWindowError } from "./weeklyWindows";
export function useBusinessState(__props={},__emit=()=>{}) {
const model = mobileModel(__props, __emit, { required: true });
const windows = computed(() => Array.isArray(model.value.windows) ? model.value.windows : []);
const exceptions = computed(() => Array.isArray(model.value.exceptions) ? model.value.exceptions : []);
const days = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
const times = Array.from({ length: 96 }, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`);
const groups = ref([]);
let nextKey = 0;
let writtenWindows = null;
watch(() => model.value.windows, () => {
    if (toRaw(model.value.windows) !== writtenWindows)
        groups.value = groupWeeklyWindows(windows.value).map(group => ({ ...group, key: nextKey++ }));
}, { immediate: true, flush: 'sync' });
const expandedWindows = computed(() => expandWeeklyWindows(groups.value));
const windowError = computed(() => {
    if (groups.value.some(group => !group.weekdays.length))
        return '请为每行至少选择一个星期。';
    if (groups.value.some(group => !group.times.length))
        return '请为每行至少添加一个时间段。';
    return weeklyWindowError(expandedWindows.value);
});
void 0;
function updateWindows() {
    writtenWindows = expandedWindows.value;
    model.value = { ...model.value, windows: writtenWindows };
}
function addRow() { groups.value.push({ key: nextKey++, weekdays: [1, 2, 3, 4, 5], times: [{ start: '09:00', end: '12:00' }] }); updateWindows(); }
function groupDaysLabel(group) { return [...group.weekdays].sort((a, b) => a - b).map(day => days[day - 1]).join('、'); }
function addTime(group) {
    const latestEnd = group.times.reduce((latest, time) => Math.max(latest, time.end ? Number(time.end.slice(0, 2)) * 60 + Number(time.end.slice(3)) : 0), 0);
    const start = group.times.length ? Math.max(14 * 60, latestEnd) : 9 * 60;
    const clock = (minute) => `${String(Math.floor(minute / 60)).padStart(2, '0')}:${String(minute % 60).padStart(2, '0')}`;
    group.times.push(start < 1440 ? { start: clock(start), end: clock(Math.min(start + 4 * 60, 1440)) } : { start: '', end: '' });
    updateWindows();
}
function removeTime(group, index) { group.times.splice(index, 1); updateWindows(); }
function removeRow(key) { groups.value = groups.value.filter(group => group.key !== key); updateWindows(); }
function addException() { model.value = { ...model.value, exceptions: [...(model.value.exceptions || []), { date: '', start: '09:00', end: '18:00', available: false, reason: '' }] }; }
function remove(key, index) { model.value = { ...model.value, [key]: (model.value[key] || []).filter((_, i) => i !== index) }; }
return {model,windows,exceptions,days,times,groups,nextKey,writtenWindows,expandedWindows,windowError,updateWindows,addRow,groupDaysLabel,addTime,removeTime,removeRow,addException,remove};
}
