// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, onBeforeUnmount } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import axios from "axios";
export function useBusinessState(__props={},__emit=()=>{}) {
const OfferPdfPreview = void 0;
const props = __props;
const emit = __emit;
const service = useDataService('offerList'), busy = ref(false), status = ref(''), pdfOpen = ref(false), pdfUrl = ref(''), taskId = ref('');
let sequence = 0, objectUrl = '';
async function query(action, input) { const key = 'offer.' + action; const res = await service.button(props.button || 'preview').query({ [key]: input }); const d = dataset(res, key); return d?.data ?? d; }
async function run(format, preview = false) {
    if (busy.value || props.disabled || props.beforeExport?.() === false)
        return;
    const run = ++sequence;
    busy.value = true;
    status.value = '正在准备文书…';
    try {
        let task = await query('documentExport', { scope: props.scope, ...(props.id ? { id: props.id } : {}), ...(props.versionId ? { versionId: props.versionId } : {}), ...(props.revision != null ? { expectedRevision: props.revision } : {}), ...(props.data ? { data: props.data } : {}), ...(props.documentJson ? { documentJson: props.documentJson } : {}), ...(props.content != null ? { content: props.content } : {}), ...(props.name ? { name: props.name } : {}), retry: true });
        taskId.value = String(task.taskId);
        for (let i = 0; task.state !== 'succeeded'; i++) {
            if (run !== sequence)
                return;
            if (task.state === 'failed')
                throw new Error(task.errorMessage || '文书生成失败');
            if (i >= 180)
                throw new Error('生成仍在后台进行，请稍后重试查看');
            status.value = task.state === 'running' ? '正在生成Word和PDF…' : '文书排队中…';
            await new Promise(resolve => setTimeout(resolve, 1000));
            if (run !== sequence)
                return;
            task = await query('documentStatus', { taskId: task.taskId });
        }
        const permit = await query('documentStatus', { taskId: task.taskId, format });
        const response = await axios.get(String(import.meta.env.VITE_APP_BUSI_HOST || '').replace(/\/$/, '') + permit.path, { headers: { 'X-HR-Asset-Ticket': permit.ticket }, responseType: 'blob' });
        if (run !== sequence)
            return;
        if (response.data.type.includes('json'))
            throw new Error(JSON.parse(await response.data.text()).msg);
        const url = URL.createObjectURL(response.data);
        if (preview) {
            if (objectUrl)
                URL.revokeObjectURL(objectUrl);
            objectUrl = url;
            pdfUrl.value = url;
            pdfOpen.value = true;
        }
        else {
            const a = document.createElement('a');
            a.href = url;
            a.download = permit.fileName;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 10000);
        }
        status.value = task.draft ? '草稿文书已生成' : '正式文书已准备';
        emit('prepared');
    }
    catch (e) {
        status.value = e instanceof Error ? e.message : '文书生成失败';
        ElMessage.error(status.value);
    }
    finally {
        if (run === sequence)
            busy.value = false;
    }
}
onBeforeUnmount(() => {
    sequence++;
    if (objectUrl)
        URL.revokeObjectURL(objectUrl);
});
return {OfferPdfPreview,props,emit,service,busy,status,pdfOpen,pdfUrl,taskId,sequence,objectUrl,query,run};
}
