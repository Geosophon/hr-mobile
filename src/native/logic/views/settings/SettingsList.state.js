// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { useRoute } from "vue-router";
import { computed, onActivated, onBeforeUnmount, onMounted, provide, ref, watch } from "vue";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset,rows} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import { useWindowSize } from "@vueuse/core";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const route = useRoute();
const props = __props;
const service = useDataService(props.menuId), { width } = useWindowSize();
const data = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 }), defaults = ref({});
const conditionFC = ref(FormConfig.fromRows([])), editorFC = ref(FormConfig.fromRows([])), options = ref([]);
const form = ref({}), formRef = ref(), editor = ref(false), busy = ref(false), error = ref(''), result = ref(), resultOpen = ref(false);
const editorBusy = ref(false), editorError = ref(''), savedFields = ref('');
const previewBusy = ref(false);
const testOpen = ref(false), testAgent = ref(), testBusy = ref(false);
const testModels = computed(() => boundModels(testAgent.value));
const detailOpen = ref(false), detailData = ref(), detailBusy = ref(false);
const editorLocked = computed(() => editorBusy.value || previewBusy.value);
const fields = computed(() => (data.value.formConfig || []).flatMap((g) => (g.formItems || []).map((f) => f.model)));
const agentEditor = computed(() => props.model === 'agent');
const editorModels = computed(() => boundModels(form.value));
function boundModels(agent) { const ids = Array.isArray(agent?.modelIds) ? agent.modelIds : agent?.modelId ? [agent.modelId] : []; return ids.map((id) => options.value.find(option => String(option.value) === String(id))).filter(Boolean); }
function modelNames(agent) { return boundModels(agent).map(option => option.label).join('、') || '未绑定'; }
function editableFields() { return Object.fromEntries(fields.value.map((k) => [k, form.value[k] ?? ''])); }
const editorChanged = computed(() => JSON.stringify(editableFields()) !== savedFields.value);
const tableConfig = computed(() => ({ columns: data.value.columns || [], multiSelect: false, rowConfig: { drag: false }, opsWidth: 240 }));
const ops = computed(() => ({ ...data.value.buttonConfig, more: { max: width.value <= 720 ? 2 : 4 }, filter: (b, row) => props.model === 'agent' && b.buttonId === 'history' ? false : b.buttonId === 'enable' ? row.status === 'disabled' : ['disable', 'test', 'publish'].includes(b.buttonId) ? row.status !== 'disabled' : true }));
const statusText = { enabled: '启用', disabled: '停用', draft: '草稿', published: '已发布', untested: '未测试', running: '测试中', succeeded: '测试通过', failed: '测试未通过', unknown: '结果待核查' };
function kindText(value) { return (data.value.formConfig || []).flatMap((g) => g.formItems || []).find((f) => f.model === 'kind')?.options?.find((o) => o.value === value)?.label || value; }
function unwrap(res, key) { const v = dataset(res, key); return v?.data ?? v; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    busy.value = true;
    error.value = '';
    try {
        const query = { [`${props.model}.list`]: { ...condition.value, ...page.value, requireConfig: Constant.RequireAllConfig }, [`${props.model}.defaults`]: {} };
        if (props.optionsKey)
            query[props.optionsKey] = {};
        const res = await service.button('search').query(query);
        data.value = resolveDataset(res, `${props.model}.list`);
        defaults.value = unwrap(res, `${props.model}.defaults`) || {};
        conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
        if (props.optionsKey)
            options.value = rows(res, props.optionsKey) || [];
    }
    catch (e) {
        error.value = e.message || '设置加载失败';
    }
    finally {
        busy.value = false;
    }
}
async function edit(row) {
    busy.value = true;
    try {
        form.value = row ? { ...unwrap(await service.button('detail').query({ [`${props.model}.detail`]: { id: row.id } }), `${props.model}.detail`), keyAction: 'keep', secret: '' } : { ...defaults.value };
        editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        if (fields.value.includes('modelIds'))
            editorFC.value.modify({ id: 'modelIds', options: options.value });
        if (!row && Array.isArray(defaults.value.availableKinds)) {
            const kind = (data.value.formConfig || []).flatMap((g) => g.formItems || []).find((f) => f.model === 'kind');
            editorFC.value.modify({ id: 'kind', options: (kind?.options || []).filter((o) => defaults.value.availableKinds.includes(o.value)) });
        }
        if (row)
            editorFC.value.modify({ id: 'code', attrs: { disabled: true } });
        if (row && fields.value.includes('kind'))
            editorFC.value.modify({ id: 'kind', attrs: { disabled: true } });
        if (fields.value.includes('secret'))
            editorFC.value.modify({ id: 'secret', attrs: { disabled: form.value.keyAction !== 'replace' } });
        savedFields.value = JSON.stringify(editableFields());
        editorError.value = '';
        editor.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '配置读取失败');
    }
    finally {
        busy.value = false;
    }
}
watch(() => form.value.keyAction, value => {
    if (fields.value.includes('secret')) {
        editorFC.value.modify({ id: 'secret', attrs: { disabled: value !== 'replace' } });
        if (value !== 'replace')
            form.value.secret = '';
    }
});
async function persistEditor() {
    const input = Object.fromEntries(fields.value.map((k) => [k, form.value[k]]));
    if (form.value.id)
        Object.assign(input, { id: form.value.id, expectedRevision: form.value.revision });
    const res = await service.button('save').exec({ [`${props.model}.save`]: input });
    Object.assign(form.value, unwrap(res, `${props.model}.save`));
    form.value.secret = '';
    savedFields.value = JSON.stringify(editableFields());
}
async function save() {
    if (busy.value || editorLocked.value)
        return;
    editorBusy.value = true;
    editorError.value = '';
    try {
        const valid = await formRef.value?.validate?.();
        if (valid === false)
            return;
        await persistEditor();
        if (!agentEditor.value)
            editor.value = false;
        ElMessage.success('配置已保存');
        await load();
    }
    catch (e) {
        editorError.value = e.message || '配置保存失败';
        ElMessage.error(editorError.value);
    }
    finally {
        editorBusy.value = false;
    }
}
function capacityUpdated(agent) { detailData.value = agent; load(); }
async function showDetail(row) {
    busy.value = true;
    try {
        detailData.value = unwrap(await service.button('detail').query({ 'agent.detail': { id: row.id } }), 'agent.detail');
        detailOpen.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '智能体详情读取失败');
    }
    finally {
        busy.value = false;
    }
}
let callRefreshSequence = 0;
async function refreshCalls(page = 1) {
    if (!detailData.value || detailBusy.value)
        return;
    const id = detailData.value.id, sequence = ++callRefreshSequence;
    detailBusy.value = true;
    try {
        const next = unwrap(await service.button('detail').query({ 'agent.detail': { id, callPage: page } }), 'agent.detail');
        if (detailOpen.value && sequence === callRefreshSequence && String(detailData.value?.id) === String(id))
            detailData.value = next;
    }
    catch (e) {
        ElMessage.error(e.message || '调用记录读取失败');
    }
    finally {
        detailBusy.value = false;
    }
}
watch(() => route.query.recordId, id => {
    if (props.model === 'agent' && /^\d+$/.test(String(id)))
        showDetail({ id: String(id) });
}, { immediate: true });
async function showVersions() {
    if (!detailData.value || detailBusy.value)
        return;
    detailBusy.value = true;
    try {
        const res = await service.button('history').query({ 'agent.history': { id: detailData.value.id } });
        result.value = { versions: unwrap(res, 'agent.history') };
        resultOpen.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '版本记录读取失败');
    }
    finally {
        detailBusy.value = false;
    }
}
async function showTest(row) {
    busy.value = true;
    try {
        testAgent.value = { ...unwrap(await service.button('detail').query({ 'agent.detail': { id: row.id } }), 'agent.detail') };
        testOpen.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '智能体测试配置读取失败');
    }
    finally {
        busy.value = false;
    }
}
async function action(button, row) {
    if (button.buttonId === 'test' && agentEditor.value) {
        await showTest(row);
        return;
    }
    if (button.buttonId === 'detail' && agentEditor.value) {
        await showDetail(row);
        return;
    }
    if (button.buttonId === 'modify' || button.buttonId === 'detail') {
        await edit(row);
        return;
    }
    busy.value = true;
    try {
        const id = button.buttonId;
        if (!['test', 'publish', 'disable', 'enable', 'history'].includes(id))
            return;
        if (agentEditor.value && id === 'publish') {
            const latest = unwrap(await service.button('detail').query({ 'agent.detail': { id: row.id } }), 'agent.detail');
            if (String(latest.revision) !== String(row.revision)) {
                await load();
                ElMessage.warning('智能体草稿已更新，列表已刷新，请核对后重新发布');
                return;
            }
            detailData.value = latest;
            detailOpen.value = true;
        }
        const res = await service.button(id).query({ [`${props.model}.${id}`]: { id: row.id, ...(id === 'history' ? {} : { expectedRevision: row.revision, ...(agentEditor.value && ['test', 'publish'].includes(id) ? { requestKey: crypto.randomUUID() } : {}) }) } }, id === 'test' || id === 'publish' ? { requestTimeout: props.model === 'agent' ? (id === 'publish' ? 1050000 : 780000) : 250000 } : undefined);
        const output = unwrap(res, `${props.model}.${id}`);
        if (output?.operationId) {
            ElMessage.success('任务已受理，可在智能体详情查看进度与结果');
        }
        else if (id === 'test') {
            result.value = output;
            resultOpen.value = true;
            ElMessage.info('测试结果已更新，请查看详情');
        }
        else if (id === 'history') {
            result.value = { versions: output };
            resultOpen.value = true;
        }
        else
            ElMessage.success('操作已保存');
        await load();
        if (agentEditor.value && detailOpen.value)
            await refreshCalls();
    }
    catch (e) {
        const message = e.message || '操作未完成';
        await load();
        ElMessage.error(message);
    }
    finally {
        busy.value = false;
    }
}
function reset() { condition.value = {}; load(true); }
provide(refreshBusinessKey, () => load());
const refresh = () => load();
onMounted(() => { load(); window.addEventListener('hr:refresh-page', refresh); });
onActivated(() => load());
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', refresh));
return {route,props,service,width,data,condition,page,defaults,conditionFC,editorFC,options,form,formRef,editor,busy,error,result,resultOpen,editorBusy,editorError,savedFields,previewBusy,testOpen,testAgent,testBusy,testModels,detailOpen,detailData,detailBusy,editorLocked,fields,agentEditor,editorModels,boundModels,modelNames,editableFields,editorChanged,tableConfig,ops,statusText,kindText,unwrap,load,edit,persistEditor,save,capacityUpdated,showDetail,callRefreshSequence,refreshCalls,showVersions,showTest,action,reset,refresh};
}
