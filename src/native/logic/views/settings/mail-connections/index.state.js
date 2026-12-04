// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, onMounted, provide, ref } from "vue";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('mailConnectionList'), data = ref({}), busy = ref(false), error = ref(''), editor = ref(false), saving = ref(false), options = ref({}), form = ref({}), page = ref({ page: 1, pageSize: 20 }), condition = ref({}), conditionFC = ref(new FormConfig([])), editorFC = ref(new FormConfig([])), formRef = ref(), folders = ref([]), jobWords = ref(''), excludePhrases = ref('');
const config = computed(() => ({ columns: data.value.columns || [], multiSelect: false, rowConfig: { drag: false } }));
let alive = true, sequence = 0;
function unwrap(res, key) { const value = dataset(res, key); return value?.data ?? value; }
async function load() {
    const version = ++sequence;
    busy.value = true;
    error.value = '';
    try {
        const res = await service.button('search').query({ 'mailConnection.list': { ...condition.value, ...page.value, requireConfig: Constant.RequireAllConfig } });
        if (alive && version === sequence) {
            data.value = resolveDataset(res, 'mailConnection.list');
            conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
        }
    }
    catch (e) {
        if (alive)
            error.value = e instanceof Error ? e.message : '邮箱配置读取失败';
    }
    finally {
        if (alive && version === sequence)
            busy.value = false;
    }
}
async function edit(row) {
    busy.value = true;
    try {
        options.value = unwrap(await service.button('owners').query({ 'mailConnection.owners': {} }), 'mailConnection.owners');
        form.value = row ? { ...unwrap(await service.button('detail').query({ 'mailConnection.detail': { id: row.id } }), 'mailConnection.detail'), secret: '' } : { ...options.value.defaults, secret: '' };
        editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        editorFC.value.modify({ id: 'ownerId', options: options.value.employees || [] });
        jobWords.value = (form.value.rulesConfig?.jobWords || []).join('\n');
        excludePhrases.value = (form.value.rulesConfig?.excludePhrases || []).join('\n');
        folders.value = [];
        editor.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '邮箱配置打开失败');
    }
    finally {
        busy.value = false;
    }
}
async function save() {
    if (saving.value)
        return;
    saving.value = true;
    try {
        if (await formRef.value?.validate?.() === false)
            return;
        const fields = ['name', 'email', 'host', 'port', 'folder', 'ownerId', 'captureMode', 'sinceAt', 'intervalSeconds', 'secret'];
        const input = Object.fromEntries(fields.map(key => [key, form.value[key]]));
        input.rulesConfig = { jobWords: jobWords.value.split('\n').map(x => x.trim()).filter(Boolean), excludePhrases: excludePhrases.value.split('\n').map(x => x.trim()).filter(Boolean) };
        if (form.value.id)
            Object.assign(input, { id: form.value.id, expectedRevision: form.value.revision });
        form.value = { ...unwrap(await service.button('save').exec({ 'mailConnection.save': input }), 'mailConnection.save'), secret: '' };
        editor.value = false;
        ElMessage.success('配置已保存，请测试连接后启用');
        await load();
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '邮箱配置保存失败');
    }
    finally {
        saving.value = false;
    }
}
async function action(name, row) {
    if (busy.value)
        return;
    busy.value = true;
    try {
        if (name === 'resync')
            await ElMessageBox.confirm('重建会使用配置中的首次采集范围。原记录和已收录资料将保留，请先停用连接。', '重建采集起点', { type: 'warning' });
        const result = unwrap(await service.button(name).exec({ [`mailConnection.${name}`]: { id: row.id, expectedRevision: row.revision, ...(name === 'resync' ? { confirmed: true } : {}) } }), `mailConnection.${name}`);
        if (name === 'folders') {
            folders.value = result;
            ElMessage.success('只读连接验证成功，未采集邮件内容');
        }
        else
            ElMessage.success(name === 'sync' ? '同步请求已受理' : '操作已保存');
        await load();
        return true;
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close')
            ElMessage.error(e instanceof Error ? e.message : '邮箱操作未完成');
        return false;
    }
    finally {
        busy.value = false;
    }
}
onMounted(load);
onBeforeUnmount(() => { alive = false; sequence++; });
provide(refreshBusinessKey, load);
return {service,data,busy,error,editor,saving,options,form,page,condition,conditionFC,editorFC,formRef,folders,jobWords,excludePhrases,config,alive,sequence,unwrap,load,edit,save,action};
}
