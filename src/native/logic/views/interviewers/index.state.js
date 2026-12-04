// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onMounted, onActivated, onBeforeUnmount, provide, ref } from "vue";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { useWindowSize } from "@vueuse/core";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const service = useDataService('interviewerList'), { width } = useWindowSize(), data = ref({}), options = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 });
const timeRef = ref();
const conditionFC = ref(FormConfig.fromRows([])), editorFC = ref(FormConfig.fromRows([])), editor = ref(false), form = ref({}), formRef = ref(), busy = ref(false), error = ref('');
const config = computed(() => ({ columns: data.value.columns || [], multiSelect: false, rowConfig: { drag: false }, opsWidth: 120 }));
const eligibleIds = computed(() => new Set((options.value.eligibleEmployeeIds || []).map(String)));
const operations = computed(() => ({ ...data.value.buttonConfig, filter: (button, row) => button.buttonId !== 'remove' || !eligibleIds.value.has(String(row.employeeId)) }));
function value(res, key) { const d = dataset(res, key); return d?.data ?? d; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    busy.value = true;
    error.value = '';
    try {
        const result = await service.button('search').query({ 'interviewer.list': { ...condition.value, ...page.value, requireConfig: Constant.RequireAllConfig }, 'interviewer.options': {} });
        data.value = resolveDataset(result, 'interviewer.list');
        options.value = value(result, 'interviewer.options') || {};
        conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
    }
    catch (e) {
        error.value = e.message || '面试官加载失败';
    }
    finally {
        busy.value = false;
    }
}
async function edit(row) {
    busy.value = true;
    try {
        form.value = value(await service.button('detail').query({ 'interviewer.detail': { id: row.id } }), 'interviewer.detail');
        editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        editorFC.value.modify({ id: 'employeeId', options: options.value.employees || [], attrs: { disabled: true } });
        editorFC.value.modify({ id: 'jobIds', slot: true });
        editor.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '面试官读取失败');
    }
    finally {
        busy.value = false;
    }
}
async function save() {
    if (busy.value)
        return;
    if (await formRef.value?.validate?.() === false)
        return;
    if (timeRef.value?.validate() === false) {
        ElMessage.error('请先修正一般可面试时间设置');
        return;
    }
    busy.value = true;
    try {
        const input = Object.fromEntries(['employeeId', 'enabled', 'weeklyLimit', 'jobIds', 'includedRounds', 'excludedRounds', 'windows', 'exceptions'].map(key => [key, form.value[key]]));
        if (form.value.id)
            Object.assign(input, { id: form.value.id, expectedRevision: form.value.revision });
        await service.button('save').exec({ 'interviewer.save': input });
        editor.value = false;
        ElMessage.success('面试官设置已保存');
        await load();
    }
    catch (e) {
        ElMessage.error(e.message || '设置未保存');
    }
    finally {
        busy.value = false;
    }
}
function action(button, row) {
    if (button.buttonId === 'remove')
        remove(row);
    else if (button.buttonId === 'modify' || button.buttonId === 'detail')
        edit(row);
}
async function remove(row) {
    if (busy.value)
        return;
    try {
        await ElMessageBox.confirm(`删除“${row.employeeName}”的面试官配置及可用时间？此操作不可恢复，平台账号和角色会保留；已有面试安排记录的人员不能删除。`, '删除面试官', { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' });
    }
    catch {
        return;
    }
    if (busy.value)
        return;
    busy.value = true;
    try {
        await service.button('remove').exec({ 'interviewer.remove': { id: row.id, expectedRevision: row.revision } });
        ElMessage.success('面试官配置已删除');
        await load();
    }
    catch (e) {
        ElMessage.error(e?.message || e?.msg || e?.response?.data?.msg || '面试官未删除');
    }
    finally {
        busy.value = false;
    }
}
function reset() { condition.value = {}; load(true); }
const refresh = () => load();
provide(refreshBusinessKey, refresh);
onMounted(() => { load(); window.addEventListener('hr:refresh-page', refresh); });
onActivated(() => load());
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', refresh));
return {service,width,data,options,condition,page,timeRef,conditionFC,editorFC,editor,form,formRef,busy,error,config,eligibleIds,operations,value,load,edit,save,action,remove,reset,refresh};
}
