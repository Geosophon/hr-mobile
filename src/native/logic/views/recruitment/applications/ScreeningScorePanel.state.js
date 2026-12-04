// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { ref, watch } from "vue";
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import { emptyAdjustment, adjustmentError, adjustmentInput } from "./screeningScores";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const service = useDataService(props.menu);
const editing = ref(false), busy = ref(false), form = ref(emptyAdjustment());
watch(() => [props.record.id, props.record.revision], () => { editing.value = false; form.value = emptyAdjustment(); });
function edit() { form.value = { enabled: true, score: props.record.screeningScore?.finalScore == null ? undefined : Number(props.record.screeningScore.finalScore), reason: '' }; editing.value = true; }
async function save() {
    if (busy.value || !props.record.screeningScore?.canAdjust)
        return;
    const issue = adjustmentError(form.value, props.record.screeningScore.finalScore);
    if (!form.value.enabled || issue) {
        ElMessage.error(issue || '请勾选人工调整得分');
        return;
    }
    busy.value = true;
    try {
        await service.button('audit').exec({ 'recruitment.screen': { id: props.record.id, expectedRevision: props.record.revision, action: 'adjustScore', ...adjustmentInput(form.value) } });
        editing.value = false;
        ElMessage.success('评分已调整');
        emit('changed');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '改分失败，请刷新详情后重试');
    }
    finally {
        busy.value = false;
    }
}
function stamp(value) {
    if (!value)
        return '—';
    const raw = String(value).replace(' ', 'T'), date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + 'Z');
    return isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
return {props,emit,service,editing,busy,form,edit,save,stamp};
}
