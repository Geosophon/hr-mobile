// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import { readInterviewTranscript } from "./evaluationAI";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props;
const emit = __emit;
const service = useDataService(props.context.menu), transcript = ref(''), notes = ref(''), state = ref('idle'), error = ref(''), loading = ref(false), submitting = ref(false), result = ref(), call = ref(), fileInput = ref(), callId = ref('');
const active = computed(() => submitting.value || ['queued', 'running', 'result_ready'].includes(state.value));
watch(() => active.value || loading.value, value => emit('busy', value), { immediate: true });
let timer, disposed = false, applyOnComplete = false;
function stop() {
    if (timer)
        clearTimeout(timer);
    timer = undefined;
}
async function request(action, extra = {}) {
    const key = `${props.context.model}.generateEvaluation`;
    const response = await service.button('detail').exec({ [key]: { action, appointmentId: props.context.appointmentId, expectedRevision: props.context.revision, ...extra } });
    const data = dataset(response, key);
    return (data?.data ?? data);
}
function receive(data, restore = false) {
    if (disposed)
        return;
    state.value = data.state;
    callId.value = String(data.callId || '');
    call.value = data.call;
    result.value = data.evaluation;
    if (restore) {
        transcript.value = data.transcript || '';
        notes.value = data.interviewerNotes || '';
        applyOnComplete = ['queued', 'running', 'result_ready'].includes(data.state);
    }
    if (data.state === 'succeeded' && data.evaluation && applyOnComplete) {
        emit('generated', data.evaluation);
        applyOnComplete = false;
        ElMessage.success('AI评价已填入表单，请核对后保存');
    }
    if (['queued', 'running', 'result_ready'].includes(data.state))
        timer = setTimeout(refresh, 1500);
    else if (!['idle', 'succeeded'].includes(data.state))
        error.value = data.errorMessage || 'AI评价生成未完成，请检查调用记录后重试';
}
async function refresh() {
    stop();
    try {
        const data = await request(callId.value ? 'status' : 'latest', callId.value ? { callId: callId.value } : {});
        if (disposed)
            return;
        error.value = '';
        receive(data);
    }
    catch (e) {
        if (!disposed)
            error.value = e instanceof Error ? e.message : '生成状态读取失败，请刷新生成状态';
    }
}
async function generate() {
    if (active.value || loading.value || props.disabled || !transcript.value.trim())
        return;
    stop();
    submitting.value = true;
    error.value = '';
    applyOnComplete = true;
    try {
        receive(await request('generate', { requestKey: crypto.randomUUID(), transcript: transcript.value, interviewerNotes: notes.value }));
    }
    catch (e) {
        if (!disposed) {
            applyOnComplete = false;
            error.value = e instanceof Error ? e.message : 'AI评价提交失败';
            try {
                receive(await request('latest'));
            }
            catch {
                error.value += '；生成状态暂时无法读取，请刷新生成状态';
            }
        }
    }
    finally {
        submitting.value = false;
    }
}
async function importFile(event) {
    const input = event.target, file = input.files?.[0];
    input.value = '';
    if (!file)
        return;
    loading.value = true;
    error.value = '';
    try {
        const text = await readInterviewTranscript(file);
        if (!disposed)
            transcript.value = text;
    }
    catch (e) {
        if (!disposed)
            error.value = e instanceof Error ? e.message : '文字文件读取失败';
    }
    finally {
        loading.value = false;
    }
}
onMounted(async () => {
    loading.value = true;
    try {
        receive(await request('latest'), true);
    }
    catch (e) {
        if (!disposed)
            error.value = e instanceof Error ? e.message : 'AI评价历史读取失败';
    }
    finally {
        loading.value = false;
    }
});
onBeforeUnmount(() => { disposed = true; stop(); emit('busy', false); });
function useRtcTranscript(){if(!props.context.rtcTranscript)return;if(props.context.rtcTranscript.length>60000){error.value='本场文字超过60000字，请核对后分段整理';return}transcript.value=props.context.rtcTranscript;notes.value=props.context.rtcNotes||notes.value}
return {useRtcTranscript,props,emit,service,transcript,notes,state,error,loading,submitting,result,call,fileInput,callId,active,timer,disposed,applyOnComplete,stop,request,receive,refresh,generate,importFile};
}
