// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, nextTick, onBeforeUnmount, ref } from "vue";
import {getSessionId} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { getBusinessBaseUrl } from "@native/services";
import { recoverExpiredSession, SessionExpiredError } from "@native/services/session-expiry";
import { consumeDebugStream } from "./debugStream";
import { prepareUploadImage } from "@native/domain/imageUpload";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const preparing = ref(false);
const busy = ref(false), text = ref(''), error = ref(''), files = ref([]), signature = ref(''), dragDepth = ref(0), conversation = ref();
const service = useDataService('agentList');
let controller, stopped = false, taskId;
onBeforeUnmount(() => controller?.abort());
const messages = ref([]);
const boundIds = computed(() => Array.isArray(props.agent.modelIds) ? props.agent.modelIds : props.agent.modelId ? [props.agent.modelId] : []);
const boundModels = computed(() => props.models || []);
const currentSignature = computed(() => JSON.stringify([props.agent.id, props.agent.kind, boundIds.value, props.agent.prompt]));
const changed = computed(() => !!signature.value && signature.value !== currentSignature.value);
const blocked = computed(() => !props.agent.id ? '请先保存智能体草稿，再进行交互测试。' : props.agent.status === 'disabled' ? '智能体已停用，请先启用。' : !boundIds.value.length ? '请在左侧选择绑定大模型。' : !boundModels.value.some(model => model.status !== 'disabled' && model.testState === 'succeeded') ? '至少一个绑定模型须在大模型管理通过连接测试。' : changed.value ? '提示词或绑定模型已变化，请清空旧对话后再测试。' : '');
const disabled = computed(() => busy.value || preparing.value || props.locked || !!blocked.value);
function clear() {
    if (busy.value || preparing.value || props.locked)
        return;
    messages.value = [];
    signature.value = '';
    error.value = '';
}
function sample() {
    if (busy.value || preparing.value || props.locked)
        return;
    text.value = props.agent.debugSample ? JSON.stringify(props.agent.debugSample, null, 2) : '请分析这段合成测试文字。';
}
async function addFiles(incoming) {
    if (busy.value || preparing.value || props.locked || !incoming.length)
        return;
    if (files.value.length + incoming.length > 3) {
        error.value = '最多3个附件';
        return;
    }
    if (incoming.some(file => !file.size || !/\.(pdf|docx|txt|md|png|jpe?g)$/i.test(file.name))) {
        error.value = '请选择PDF、DOCX、UTF-8 TXT/MD或PNG/JPG文件';
        return;
    }
    preparing.value = true;
    emit('busy', true);
    error.value = '';
    try {
        const prepared = [];
        for (const file of incoming)
            prepared.push(await prepareUploadImage(file, 2 * 1024 * 1024));
        const selected = [...files.value, ...prepared];
        if (selected.reduce((sum, file) => sum + file.size, 0) > 6 * 1024 * 1024)
            throw new Error('附件合计不超过6MiB，图片已自动压缩，请减少附件或缩小文档');
        files.value = selected;
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '图片自动处理失败，请重新选择';
    }
    finally {
        preparing.value = false;
        emit('busy', false);
    }
}
function choose(event) { const input = event.target; addFiles(Array.from(input.files || [])); input.value = ''; }
function paste(event) {
    const incoming = Array.from(event.clipboardData?.items || []).filter(item => item.kind === 'file').map(item => item.getAsFile()).filter((file) => !!file);
    if (incoming.length) {
        event.preventDefault();
        addFiles(incoming);
    }
}
function drag(event, enter = false) {
    if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
        if (enter)
            dragDepth.value++;
    }
}
function drop(event) {
    if (event.dataTransfer?.types.includes('Files')) {
        event.preventDefault();
        dragDepth.value = 0;
        addFiles(Array.from(event.dataTransfer.files));
    }
}
async function stop() {
    if (!taskId) {
        error.value = '任务正在提交，请稍后停止';
        return;
    }
    try {
        await service.button('taskCancel').exec({ 'agent.taskCancel': { id: taskId, revision: 1 } });
        stopped = true;
        controller?.abort();
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '停止任务未成功，请在智能体详情查看状态';
    }
}
async function encode(file) {
    const bytes = new Uint8Array(await file.arrayBuffer());
    let value = '';
    for (let index = 0; index < bytes.length; index += 32768)
        value += String.fromCharCode(...bytes.subarray(index, index + 32768));
    return { name: file.name, data: btoa(value) };
}
async function send() {
    if (disabled.value)
        return;
    if (!text.value.trim() && !files.value.length) {
        error.value = '请输入测试文字或选择附件';
        return;
    }
    busy.value = true;
    emit('busy', true);
    error.value = '';
    stopped = false;
    taskId = undefined;
    controller = new AbortController();
    const content = text.value.trim(), names = files.value.map(file => file.name), sentSignature = currentSignature.value;
    let active, user;
    const timeout = setTimeout(() => controller?.abort(), 3600000);
    try {
        const attachments = await Promise.all(files.value.map(encode));
        const input = { requestKey: crypto.randomUUID(), kind: props.agent.kind, modelIds: boundIds.value, prompt: props.agent.prompt, text: content, history: messages.value.filter(message => message.complete).slice(-12).map(({ role, content }) => ({ role, content })), attachments };
        if (props.agent.id)
            Object.assign(input, { id: props.agent.id, expectedRevision: props.agent.revision });
        if (controller.signal.aborted)
            throw new DOMException('Stopped', 'AbortError');
        messages.value.push({ role: 'user', content: content || '请分析附件。', files: names, complete: false }, { role: 'assistant', content: '', result: { reasoning: '', pending: true }, complete: false });
        user = messages.value[messages.value.length - 2];
        active = messages.value[messages.value.length - 1];
        signature.value = sentSignature;
        const requestSessionId = getSessionId() || '';
        const response = await fetch(getBusinessBaseUrl().replace(/\/$/, '') + '/agent-debug/stream', { method: 'POST', headers: { 'Content-Type': 'application/json', sessionId: requestSessionId, applicationId: 'hr', clientId: 'qw' }, body: JSON.stringify(input), signal: controller.signal });
        if (response.status === 401 || (response.headers.get('content-type')?.includes('json') && Number((await response.clone().json()).code) === 401)) {
            void recoverExpiredSession(requestSessionId);
            throw new SessionExpiredError();
        }
        await consumeDebugStream(response, event => {
            if (!active)
                return;
            const result = active.result;
            const box = conversation.value, follow = !box || box.scrollHeight - box.scrollTop - box.clientHeight < 100;
            if (event.type === 'reasoning')
                result.reasoning += event.text || '';
            else if (event.type === 'content')
                active.content += event.text || '';
            else if (event.type === 'metadata' || event.type === 'usage') {
                Object.assign(result, event);
                if (event.taskId)
                    taskId = String(event.taskId);
            }
            else if (event.type === 'done') {
                Object.assign(result, event, { pending: false });
                active.complete = !!active.content && !event.truncated;
                user.complete = active.complete;
            }
            if (follow)
                nextTick(() => {
                    if (conversation.value)
                        conversation.value.scrollTop = conversation.value.scrollHeight;
                });
        }, controller.signal);
        text.value = '';
    }
    catch (e) {
        error.value = controller?.signal.aborted ? (stopped ? '已停止，收到的内容仅为部分回复。' : '查看连接已断开，后台任务仍保留，可在智能体详情查看。') : e instanceof Error ? e.message : '测试未完成，请检查绑定模型和网络';
        if (active)
            Object.assign(active.result, { pending: false, incomplete: !!(active.content || active.result?.reasoning) });
    }
    finally {
        clearTimeout(timeout);
        controller = undefined;
        busy.value = false;
        emit('busy', false);
    }
}
return {props,emit,preparing,busy,text,error,files,signature,dragDepth,conversation,service,controller,stopped,taskId,messages,boundIds,boundModels,currentSignature,changed,blocked,disabled,clear,sample,addFiles,choose,paste,drag,drop,stop,encode,send};
}
