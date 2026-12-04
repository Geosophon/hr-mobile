// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onMounted, onBeforeUnmount, provide, ref, computed } from "vue";
import { FormConfig } from "@native/logic/framework";
import {Constant,resolveDataset,dataset as resultDataset,rows} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { useWindowSize } from "@vueuse/core";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('jobList');
const { width } = useWindowSize();
const operations = computed(() => ({ ...data.value.buttonConfig, btns: (data.value.buttonConfig?.btns || []).map((entry) => entry.btn?.buttonId === 'close' ? { ...entry, btn: { ...entry.btn, label: '撤销' } } : entry), more: { max: width.value <= 720 ? 2 : 4 }, filter: (button, row) => row.status === 'published' ? !['modify', 'delete', 'publish'].includes(String(button.buttonId)) : button.buttonId !== 'close' }));
const data = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 });
const conditionFC = ref(FormConfig.fromRows([])), editorFC = ref(FormConfig.fromRows([]));
const tableConfig = computed(() => ({ columns: data.value.columns || [], multiSelect: false, rowConfig: { drag: false }, opsWidth: 300 }));
const loading = ref(false), failed = ref(false), busy = ref(false), editor = ref(false), viewOnly = ref(false);
const form = ref({}), formRef = ref(), departments = ref([]), categories = ref([]);
const versions = ref([]), historyOpen = ref(false), currentVersion = ref();
const targetLabels = { any: '不限', campus: '应届生', social: '社会招聘' };
const statusLabels = { draft: '草稿', published: '招聘中', closed: '已撤销' };
const knownFields = computed(() => (data.value.formConfig || []).flatMap((g) => g.formItems || []).map((f) => f.model));
const selectedJobTitle = ref('');
const regions = ref([]);
function payload(response, key) { const value = resultDataset(response, key); return value?.data ?? value; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    loading.value = true;
    failed.value = false;
    try {
        const res = await service.button('search').query({ 'job.list': { ...condition.value, ...page.value, requireConfig: Constant.RequireAllConfig }, 'job.departments': {}, 'job.categories': {}, 'job.regions': {} });
        data.value = resolveDataset(res, 'job.list');
        conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
        departments.value = rows(res, 'job.departments') || [];
        categories.value = rows(res, 'job.categories') || [];
        regions.value = (rows(res, 'job.regions') || []).map(r => ({ code: String(r.code), name: String(r.name), parentCode: String(r.parentCode), level: String(r.level) }));
        conditionFC.value.modify({ id: 'categoryId', options: categories.value });
    }
    catch {
        failed.value = true;
    }
    finally {
        loading.value = false;
    }
}
provide(refreshBusinessKey, () => load());
function reset() { condition.value = {}; load(true); }
async function openEditor(row, detail = false) {
    var _a;
    busy.value = true;
    try {
        form.value = row ? payload(await service.button('detail').query({ 'job.detail': { id: row.id } }), 'job.detail') : { headcount: '若干', targetType: 'any', education: 'any', sortOrder: 0, interviewDurationMinutes: 30, firstInterviewMode: 'digital' };
        if (form.value.headcount == null)
            form.value.headcount = '若干';
        (_a = form.value).locationRegions || (_a.locationRegions = '[]');
        editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        editorFC.value.modify({ id: 'departmentId', options: departments.value });
        editorFC.value.modify({ id: 'categoryId', options: categories.value });
        // Field definitions and labels remain backend driven; only editor state is changed here.
        if (row)
            editorFC.value.modify({ id: 'jobCode', attrs: { disabled: true } });
        viewOnly.value = detail || form.value.status === 'published';
        editor.value = true;
    }
    finally {
        busy.value = false;
    }
}
async function save() {
    if (busy.value || viewOnly.value)
        return;
    const valid = await formRef.value?.validate();
    if (valid === false)
        return;
    busy.value = true;
    try {
        const draft = Object.fromEntries(knownFields.value.map((key) => [key, form.value[key]]));
        draft.locationRegions = form.value.locationRegions;
        if (form.value.id)
            Object.assign(draft, { id: form.value.id, expectedRevision: form.value.revision });
        await service.button('save').exec({ 'job.save': draft });
        ElMessage.success('草稿已保存；公开内容在发布后更新');
        editor.value = false;
        await load();
    }
    finally {
        busy.value = false;
    }
}
async function act(action, row) {
    if (busy.value)
        return;
    if (action === 'publish' && !row.categoryId) {
        ElMessage.warning('请先编辑职位并选择分类，再发布');
        return;
    }
    try {
        await ElMessageBox.confirm(action === 'publish' ? '将当前已保存草稿发布到应聘端，确认继续？' : '撤销发布后，应聘端不再展示此职位，已有投递和发布版本会保留。确认撤销？', action === 'publish' ? '发布职位' : '撤销发布', { confirmButtonText: action === 'publish' ? '确认发布' : '确认撤销', cancelButtonText: '取消', type: 'warning' });
    }
    catch {
        return;
    }
    busy.value = true;
    try {
        await service.button(action).exec({ [`job.${action}`]: { id: row.id, expectedRevision: row.revision } });
        ElMessage.success(action === 'publish' ? '职位已发布' : '职位已撤销发布');
        await load();
    }
    finally {
        busy.value = false;
    }
}
async function remove(row) {
    if (busy.value)
        return;
    if (row.status === 'published') {
        ElMessage.info('请先撤销发布，再删除职位');
        return;
    }
    try {
        await ElMessageBox.confirm('删除后职位将从管理列表移除，已有投递及发布版本保留。', '删除职位', { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' });
    }
    catch {
        return;
    }
    busy.value = true;
    try {
        await service.button('delete').exec({ 'job.delete': { id: row.id, expectedRevision: row.revision } });
        ElMessage.success('职位已删除');
        await load();
    }
    finally {
        busy.value = false;
    }
}
async function history(row) {
    busy.value = true;
    try {
        versions.value = rows(await service.button('history').query({ 'job.history': { id: row.id } }), 'job.history') || [];
        selectedJobTitle.value = row.title;
        currentVersion.value = versions.value[0];
        historyOpen.value = true;
    }
    finally {
        busy.value = false;
    }
}
function refresh() { load(); }
onMounted(() => { load(); window.addEventListener('hr:refresh-page', refresh); });
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', refresh));
return {service,width,operations,data,condition,page,conditionFC,editorFC,tableConfig,loading,failed,busy,editor,viewOnly,form,formRef,departments,categories,versions,historyOpen,currentVersion,targetLabels,statusLabels,knownFields,selectedJobTitle,regions,payload,load,reset,openEditor,save,act,remove,history,refresh};
}
