// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, ref, watch } from "vue";
import {dataset,useMenuStore} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit, service = useDataService('appointmentList');
const menus = useMenuStore(), requestOptions = { skipErrorMessage: true };
const permissions = computed(() => new Set((menus.buttons?.appointmentList || []).map(button => button.buttonId)));
function allowed(button) { return permissions.value.has(button); }
const copies=ref((props.appointment.arrangementCopies||[]).map(String));
let sendSignature='',sendId='';
function sendMeta(){const signature=JSON.stringify([props.appointment.id,props.appointment.revision,address.value,link.value,copies.value]);if(signature!==sendSignature){sendSignature=signature;sendId=crypto.randomUUID()}return {requestId:sendId,ccEmployeeIds:copies.value}}
watch(()=>props.appointment.id,()=>{copies.value=(props.appointment.arrangementCopies||[]).map(String);sendSignature=''})
const editing = ref(false), mode = ref(allowed('autoMeeting') ? 'auto' : 'manual'), link = ref(''), verified = ref(false), externalId = ref(''), busy = ref(false), error = ref('');
watch(() => allowed('autoMeeting'), canGenerate => {
    if (!canGenerate && mode.value === 'auto')
        mode.value = 'manual';
});
const arrangementType = ref(props.appointment.meetingMode === 'offline' ? 'offline' : 'online');
const address = ref(String(props.appointment.meetingAddress || props.appointment.companyAddresses?.[0] || ''));
watch(() => props.appointment.id, () => { arrangementType.value = props.appointment.meetingMode === 'offline' ? 'offline' : 'online'; address.value = String(props.appointment.meetingAddress || props.appointment.companyAddresses?.[0] || ''); });
const localSubmitted=ref(''),localAutoSubmitted=ref('')
function submissionKey(kind,value){return JSON.stringify([props.appointment.id,props.appointment.startAt,props.appointment.endAt,props.appointment.participantRevision,kind,String(value||'').trim()])}
const persistedKey=computed(()=>submissionKey(props.appointment.meetingMode==='offline'?'offline':'manual',props.appointment.meetingMode==='offline'?props.appointment.meetingAddress:props.appointment.meetingInvitation||props.appointment.meetingUrl))
const hasSubmission=computed(()=>!!localSubmitted.value||!!localAutoSubmitted.value||!!props.appointment.arrangementLastSendId||props.appointment.arrangementSubmitted===true||props.appointment.meetingTask?.sendState==='submitted')
const offlineSubmitted=computed(()=>{const key=submissionKey('offline',address.value);return localSubmitted.value===key||props.appointment.arrangementSubmitted===true&&persistedKey.value===key})
const manualSubmitted=computed(()=>{const key=submissionKey('manual',link.value.trim()||props.appointment.meetingInvitation||props.appointment.meetingUrl);return localSubmitted.value===key||props.appointment.arrangementSubmitted===true&&persistedKey.value===key})
const automaticSubmitted=computed(()=>preview.value?.sendState==='submitted'||props.appointment.meetingTask?.sendState==='submitted'||localAutoSubmitted.value===submissionKey('auto',props.appointment.meetingTask?.id))
watch(()=>props.appointment.id,()=>{localSubmitted.value='';localAutoSubmitted.value=''})
async function saveOffline() {
    if (busy.value || generating.value || checking.value || offlineSubmitted.value) return;
    error.value = '';
    if (!allowed('meeting')) { error.value = '当前账号未获会议安排权限'; return; }
    if (!address.value.trim()) { error.value = '请填写面试地址'; return; }
    busy.value = true;
    try {
        await service.button('meeting').exec({ 'recruitment.meeting': { id: props.appointment.id, expectedRevision: props.appointment.revision, meetingMode: 'offline', meetingAddress: address.value.trim(), verified: true, ...sendMeta() } }, requestOptions);
        localSubmitted.value=submissionKey('offline',address.value);ElMessage.success('线下安排已确认，应聘人可在申请详情查看，通知已提交'); sendSignature='';preview.value = undefined; emit('changed');
    } catch (e) { error.value = e.message || '线下安排未保存'; } finally { busy.value = false; }
}
const preview = ref(), previewVisible = ref(true), previewBusy = ref(false);
const generationQueued = ref(false);
const generating = computed(() => generationQueued.value || ['pending', 'running'].includes(props.appointment.meetingTask?.state));
const checking = computed(() => props.appointment.meetingTask?.autoRecovery?.active === true);
const setupError = computed(() => props.appointment.meetingProvider !== 'livekit' && props.appointment.meetingSetup?.ready === false ? String(props.appointment.meetingSetup.errorMessage || '自动会议配置未就绪，请联系管理员核查') : '');
const content = computed(() => preview.value?.content), schedule = computed(() => content.value?.calendar?.schedule);
function windowTime(value) { const date = new Date(String(value)); return Number.isFinite(date.getTime()) ? date.toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false }) : '待核查'; }
const cleanupPending = computed(() => props.appointment.previousArrangement?.meetingState === 'pending' || ['pending', 'running'].includes(props.appointment.previousArrangement?.calendarState));
const labels = { pending: '等待执行', running: '处理中', ready: '已生成', blocked: '待配置或处理', failed: '失败', unknown: '外部结果待核查', cancelled: '已取消', synced: '已同步', accepted: '渠道已受理', accepted_after_cancel: '业务变化后受理，待核查', succeeded: '站内可见' };
let timer;
let disposed = false, requestVersion = 0;
function stopPoll() {
    if (timer)
        clearTimeout(timer);
    timer = undefined;
}
function poll() {
    stopPoll();
    if (disposed)
        return;
    timer = setTimeout(() => {
        if (!disposed) {
            emit('changed');
            if (cleanupPending.value || generating.value || checking.value || preview.value?.sendState === 'submitted') {
                if (preview.value?.sendState === 'submitted')
                    void loadPreview();
                poll();
            }
        }
    }, checking.value ? 2000 : 4000);
}
watch(() => props.appointment.id, () => { requestVersion++; link.value = ''; verified.value = false; error.value = ''; mode.value = allowed('autoMeeting') ? 'auto' : 'manual'; editing.value = false; preview.value = undefined; previewVisible.value = true; generationQueued.value = false; });
watch(() => [props.appointment, props.appointment.id, props.appointment.revision, props.appointment.meetingTask?.state, props.appointment.meetingTask?.sendState, checking.value, cleanupPending.value], () => {
    stopPoll();
    if (props.appointment.meetingTask)
        generationQueued.value = false;
    if (cleanupPending.value || generating.value || checking.value)
        poll();
    if (props.appointment.meetingMode !== 'offline' && ['wecom','livekit'].includes(props.appointment.meetingTask?.provider) && props.appointment.meetingTask?.state === 'ready' && props.appointment.state === 'confirmed')
        void loadPreview();
}, { immediate: true });
onBeforeUnmount(() => { disposed = true; requestVersion++; stopPoll(); });
async function loadPreview() {
    if (previewBusy.value || disposed || !allowed('meetingPreview'))
        return;
    const version = requestVersion, id = props.appointment.id;
    previewBusy.value = true;
    try {
        const response = await service.button('meetingPreview').query({ 'recruitment.meetingPreview': { id,ccEmployeeIds:copies.value } }, requestOptions);
        if (disposed || version !== requestVersion || id !== props.appointment.id)
            return;
        error.value = '';
        const value = dataset(response, 'recruitment.meetingPreview');
        preview.value = value?.data ?? value;
        const outstanding = preview.value?.sendState === 'submitted' && ([preview.value?.calendar?.state, ...(preview.value?.notifications || []).map((item) => item.state)].some(state => ['pending', 'running'].includes(state)));
        if (outstanding || cleanupPending.value)
            poll();
        else if (!['pending', 'running'].includes(props.appointment.meetingTask?.state))
            stopPoll();
    }
    catch (e) {
        if (!disposed && version === requestVersion)
            error.value = e.message || '发送预览未读取';
    }
    finally {
        previewBusy.value = false;
    }
}
async function save() {
    if (busy.value || generating.value || mode.value==='manual'&&manualSubmitted.value)
        return;
    busy.value = true;
    error.value = '';
    try {
        if (!allowed(mode.value === 'auto' ? 'autoMeeting' : 'meeting'))
            throw new Error(mode.value === 'auto' ? '当前账号未获自动生成会议权限，请联系管理员授权' : '当前账号未获保存会议链接权限，请联系管理员授权');
        if (mode.value === 'auto' && setupError.value)
            throw new Error(setupError.value);
        if (mode.value === 'auto') {
            const response = await service.button('autoMeeting').exec({ 'recruitment.autoMeeting': { id: props.appointment.id, expectedRevision: props.appointment.revision } }, requestOptions);
            const result = dataset(response, 'recruitment.autoMeeting'), value = result?.data ?? result, state = value?.state;
            generationQueued.value = ['pending', 'running'].includes(state);
            if (generationQueued.value)
                poll();
            if (state === 'blocked')
                error.value = value?.errorMessage || '会议未能开始生成，请查看下方任务原因，处理配置或权限后重试。';
        }
        else {
            if (!link.value.trim() || !verified.value)
                throw new Error('请粘贴会议邀请或链接，并确认已核实');
            await service.button('meeting').exec({ 'recruitment.meeting': { id: props.appointment.id, expectedRevision: props.appointment.revision, meetingUrl: link.value.trim(), verified: true, ...sendMeta() } }, requestOptions);
        }
        if(mode.value==='manual')localSubmitted.value=submissionKey('manual',link.value);sendSignature='';previewVisible.value = true;
        editing.value = false;
        if (mode.value === 'manual')
            ElMessage.success('会议链接已保存');
        emit('changed');
    }
    catch (e) {
        error.value = e.message || '会议链接未保存';
    }
    finally {
        busy.value = false;
    }
}
function copiesChanged(){requestVersion++;if(preview.value&&preview.value.sendState!=='submitted')preview.value={...preview.value,stale:true}}
async function confirmSend() {
    if (!preview.value || busy.value || automaticSubmitted.value || preview.value.stale)
        return;
    if (!allowed('confirmMeetingSend')) {
        error.value = '当前账号未获确认发送会议权限，请联系管理员授权';
        return;
    }
    busy.value = true;
    error.value = '';
    try {
        await service.button('confirmMeetingSend').exec({ 'recruitment.confirmMeetingSend': { id: preview.value.id, expectedRevision: preview.value.appointmentRevision, previewRevision: preview.value.previewRevision, requestId:sendMeta().requestId } }, requestOptions);
        localAutoSubmitted.value=submissionKey('auto',props.appointment.meetingTask?.id);sendSignature='';ElMessage.success('已确认发送，请查看日程和通知处理状态');
        await loadPreview();
        emit('changed');
    }
    catch (e) {
        error.value = e.message || '未确认发送，请刷新预览后重试';
    }
    finally {
        busy.value = false;
    }
}
function editInvitation() { link.value = String(props.appointment.meetingInvitation || props.appointment.meetingUrl || ''); mode.value = 'manual'; verified.value = false; error.value = ''; editing.value = true; }
async function reconcile() {
    if (!allowed('meetingReconcile')) {
        error.value = '当前账号未获核查会议权限，请联系管理员授权';
        return;
    }
    const id = externalId.value.trim() || props.appointment.meetingTask?.externalMeetingId;
    if (!id)
        return;
    busy.value = true;
    error.value = '';
    try {
        await service.button('meetingReconcile').exec({ 'recruitment.meetingReconcile': { id: props.appointment.meetingTask.id, externalId: id } }, requestOptions);
        emit('changed');
    }
    catch (e) {
        error.value = e.message || '会议核查未完成';
    }
    finally {
        busy.value = false;
    }
}
return {copiesChanged,hasSubmission,offlineSubmitted,manualSubmitted,automaticSubmitted,copies,arrangementType,address,saveOffline,props,emit,service,menus,requestOptions,permissions,allowed,editing,mode,link,verified,externalId,busy,error,preview,previewVisible,previewBusy,generationQueued,generating,checking,setupError,content,schedule,windowTime,cleanupPending,labels,timer,disposed,requestVersion,stopPoll,poll,loadPreview,save,confirmSend,editInvitation,reconcile};
}
