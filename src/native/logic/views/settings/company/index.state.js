// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onActivated, onMounted, provide, ref } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { refreshBusinessKey } from "@native/logic/presentation";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('companyProfile'), records = ref([]), busy = ref(false), error = ref(''), editor = ref(false), preview = ref(false), form = ref({}), detail = ref();
const labels = { draft: '草稿', published: '当前发布', withdrawn: '已撤下/历史版本' };
async function request(button, target, input = {}) { const res = await service.button(button).query({ [`company.${target}`]: input }); const value = dataset(res, `company.${target}`); return value?.data ?? value; }
async function load() {
    busy.value = true;
    error.value = '';
    try {
        records.value = await request('search', 'list');
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '公司介绍读取失败';
    }
    finally {
        busy.value = false;
    }
}
async function edit(row) {
    try {
        const value = row ? await request('detail', 'detail', { id: row.id }) : {};
        form.value = row?.status === 'draft' ? { ...value } : { name: value.name || '', summary: value.summary || '', content: value.content || '', contact: value.contact || '', addresses: [...(value.addresses || [])] };
        form.value.addresses = [...(value.addresses || [])];
        editor.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '版本读取失败');
    }
}
async function save() {
    if (busy.value)
        return;
    busy.value = true;
    try {
        const input = { name: form.value.name, summary: form.value.summary, content: form.value.content, contact: form.value.contact, addresses: form.value.addresses || [] };
        if (form.value.id)
            Object.assign(input, { id: form.value.id, expectedRevision: form.value.revision });
        await request('save', 'save', input);
        editor.value = false;
        await load();
        ElMessage.success('草稿已保存');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '保存失败');
    }
    finally {
        busy.value = false;
    }
}
async function show(row) {
    try {
        detail.value = await request('detail', 'detail', { id: row.id });
        preview.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '预览失败');
    }
}
async function publish(row, withdraw = false) {
    try {
        await ElMessageBox.confirm(withdraw ? '撤下后公众号不再展示公司介绍，历史内容保留。' : '发布后公众号显示此版本，原发布版本保留为历史。', withdraw ? '撤下介绍' : '发布公司介绍');
        await request(withdraw ? 'withdraw' : 'publish', withdraw ? 'withdraw' : 'publish', { id: row.id, expectedRevision: row.revision });
        await load();
    }
    catch (e) {
        if (e instanceof Error)
            ElMessage.error(e.message);
    }
}
async function remove(row) {
    if (busy.value)
        return;
    if (row.status === 'published') {
        ElMessage.warning('请先撤下当前发布的公司介绍，再删除');
        return;
    }
    try {
        await ElMessageBox.confirm(`确认删除公司介绍“${row.name}”？删除后从版本列表移除，原内容及历史版本保留。`, '删除公司介绍', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' });
        busy.value = true;
        const result = await request('delete', 'delete', { id: row.id, expectedRevision: row.revision });
        if (result?.deleted !== true)
            throw new Error('删除未完成，请刷新后重试');
        await load();
        ElMessage.success('公司介绍已删除');
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close')
            ElMessage.error(e instanceof Error ? e.message : '删除失败');
    }
    finally {
        busy.value = false;
    }
}
let initialized = false;
onMounted(() => { initialized = true; load(); });
onActivated(() => {
    if (initialized)
        load();
});
provide(refreshBusinessKey, load);
return {service,records,busy,error,editor,preview,form,detail,labels,request,load,edit,save,show,publish,remove,initialized};
}
