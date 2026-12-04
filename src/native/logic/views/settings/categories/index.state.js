// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, nextTick, onActivated, onBeforeUnmount, onMounted, provide, ref } from "vue";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset,rows} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { useWindowSize } from "@vueuse/core";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const service = useDataService('jobCategoryList'), { width } = useWindowSize();
const data = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 });
const conditionFC = ref(FormConfig.fromRows([])), editorFC = ref(FormConfig.fromRows([]));
const options = ref([]), form = ref({}), formRef = ref(), modal = ref(false), busy = ref(false), error = ref('');
const categories = ref([]), selectedId = ref(''), treeKeyword = ref('');
const treeRef = ref();
const categoryTree = computed(() => {
    const nodes = new Map(), roots = [];
    const ordered = [...categories.value].sort((a, b) => Number(a.sortOrder || 0) - Number(b.sortOrder || 0) || String(a.id).localeCompare(String(b.id), 'en', { numeric: true }));
    for (const row of ordered)
        nodes.set(String(row.id), { id: String(row.id), name: String(row.name), status: String(row.status), children: [] });
    for (const row of ordered) {
        const node = nodes.get(String(row.id)), parent = nodes.get(String(row.parentId || ''));
        if (parent)
            parent.children.push(node);
        else
            roots.push(node);
    }
    return roots;
});
const filteredRows = computed(() => {
    const keyword = String(condition.value.name || '').trim().toLocaleLowerCase(), status = String(condition.value.status || '');
    return categories.value.filter(row => (!selectedId.value || String(row.id) === selectedId.value || String(row.parentId) === selectedId.value)
        && (!keyword || String(row.name).toLocaleLowerCase().includes(keyword)) && (!status || row.status === status));
});
const listRows = computed(() => filteredRows.value.slice((page.value.page - 1) * page.value.pageSize, page.value.page * page.value.pageSize));
const pageInfo = computed(() => ({ ...page.value, count: filteredRows.value.length }));
function query() { page.value.page = 1; }
function selectCategory(node) { selectedId.value = node?.id || ''; treeRef.value?.setCurrentKey(selectedId.value || undefined); query(); }
function filterTree(value, node) { return !value || node.name.toLocaleLowerCase().includes(value.toLocaleLowerCase()); }
const tableConfig = computed(() => ({ columns: data.value.columns || [], multiSelect: false, rowConfig: { drag: false }, opsWidth: 180 }));
const fields = computed(() => (data.value.formConfig || []).flatMap((g) => (g.formItems || []).map((f) => f.model)));
const ops = computed(() => data.value.buttonConfig || {});
function unwrap(res, key) { const v = dataset(res, key); return v?.data ?? v; }
function parentLabel(row) { return row.parentName || '一级分类'; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    busy.value = true;
    error.value = '';
    try {
        const res = await service.button('search').query({ 'jobCategory.list': { page: 1, pageSize: 100, requireConfig: Constant.RequireAllConfig }, 'jobCategory.options': {} });
        const result = resolveDataset(res, 'jobCategory.list'), all = rows(res, 'jobCategory.list') || [];
        const total = Number(result.pageInfo?.count ?? result.pageInfo?.total ?? 0);
        for (let current = 2; all.length < total; current++) {
            const next = await service.button('search').query({ 'jobCategory.list': { page: current, pageSize: 100, requireConfig: Constant.RequireDataConfig } });
            const batch = rows(next, 'jobCategory.list') || [];
            if (!batch.length)
                throw new Error('分类数据未完整加载，请刷新重试');
            all.push(...batch);
        }
        data.value = result;
        categories.value = all;
        conditionFC.value = FormConfig.fromRows(result.conditionFormConfig || []);
        options.value = rows(res, 'jobCategory.options') || [];
        if (selectedId.value && !all.some(row => String(row.id) === selectedId.value))
            selectedId.value = '';
        page.value.page = Math.min(page.value.page, Math.max(1, Math.ceil(filteredRows.value.length / page.value.pageSize)));
        await nextTick();
        treeRef.value?.filter(treeKeyword.value);
        treeRef.value?.setCurrentKey(selectedId.value || undefined);
    }
    catch (e) {
        error.value = e.message || '分类加载失败';
    }
    finally {
        busy.value = false;
    }
}
async function edit(row) {
    busy.value = true;
    try {
        form.value = row ? unwrap(await service.button('detail').query({ 'jobCategory.detail': { id: row.id } }), 'jobCategory.detail') : { status: 'enabled', sortOrder: 0 };
        editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        editorFC.value.modify({ id: 'parentId', options: options.value.filter(o => !o.parentId && o.value !== form.value.id) });
        if (row)
            editorFC.value.modify({ id: 'code', attrs: { disabled: true } });
        modal.value = true;
    }
    catch (e) {
        ElMessage.error(e.message || '分类读取失败');
    }
    finally {
        busy.value = false;
    }
}
async function save() {
    if (busy.value)
        return;
    const valid = await formRef.value?.validate?.();
    if (valid === false)
        return;
    busy.value = true;
    try {
        const input = Object.fromEntries(fields.value.map((key) => [key, form.value[key]]));
        if (form.value.id)
            Object.assign(input, { id: form.value.id, expectedRevision: form.value.revision });
        await service.button('save').exec({ 'jobCategory.save': input });
        modal.value = false;
        ElMessage.success('分类已保存');
        await load();
    }
    catch (e) {
        ElMessage.error(e.message || '分类保存失败');
    }
    finally {
        busy.value = false;
    }
}
async function remove(row) {
    if (busy.value)
        return;
    try {
        await ElMessageBox.confirm(`确认删除职位分类“${row.name}”？有子分类或仍被职位、面试官使用时无法删除；删除后保留历史记录。`, '删除职位分类', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' });
        busy.value = true;
        const result = unwrap(await service.button('delete').exec({ 'jobCategory.delete': { id: row.id, expectedRevision: row.revision } }), 'jobCategory.delete');
        if (result?.deleted !== true)
            throw new Error('分类删除未完成，请刷新后重试');
        await load();
        ElMessage.success('职位分类已删除');
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close')
            ElMessage.error(e instanceof Error ? e.message : '分类删除失败');
    }
    finally {
        busy.value = false;
    }
}
function action(button, row) {
    if (button.buttonId === 'modify' || button.buttonId === 'detail')
        edit(row);
    else if (button.buttonId === 'delete')
        remove(row);
}
function reset() { condition.value = {}; selectCategory(); }
provide(refreshBusinessKey, () => load());
const refresh = () => load();
onMounted(() => { load(); window.addEventListener('hr:refresh-page', refresh); });
onActivated(() => load());
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', refresh));
return {service,width,data,condition,page,conditionFC,editorFC,options,form,formRef,modal,busy,error,categories,selectedId,treeKeyword,treeRef,categoryTree,filteredRows,listRows,pageInfo,query,selectCategory,filterTree,tableConfig,fields,ops,unwrap,parentLabel,load,edit,save,remove,action,reset,refresh};
}
