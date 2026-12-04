import {interviewTime} from '@native/domain/interviewTime';
// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import {scheduleEntry,consumedScheduleQuery} from '@native/domain/scheduleEntry';
import { canGenerateBindingCode } from "./applications/offlineIntakeState";
import { screeningStageLabel } from "./applications/screeningStage";
import { emptyAdjustment, adjustmentError, adjustmentInput } from "./applications/screeningScores";
import { canRecommendJobs } from "./applications/jobRecommendationState";
import { orderApplicationActions } from "./applications/applicationActions";
import { computed, nextTick, onMounted, onActivated, onBeforeUnmount, provide, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useWindowSize } from "@vueuse/core";
import { FormConfig } from "@native/logic/framework";
import {Constant,resolveDataset,dataset as rawDataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import axios from "axios";
import { evaluationForm, evaluationError } from "./evaluationTemplate";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
const recommendationOpen = ref(false), recommendationApplication = ref();
function openRecommendation(row) { if (!canRecommendJobs(row.state, row.screenState, row.ai, row.latestConclusion)) return; recommendationApplication.value = row; recommendationOpen.value = true; }
function recommendationChanged(updated) {
    load();
    if (detailOpen.value)
        refreshDetail();
    if (updated && modal.value && currentButton.value.buttonId === 'audit' && String(selected.value.id) === String(updated.id) && String(selected.value.revision) !== String(updated.revision))
        modal.value = false;
}
const plannerOpen = ref(false), plannerAppointment = ref(), plannerEntry = ref();
const interestOpen=ref(false),interestPeople=ref([]),interestChoose=ref(false),interestApplication=ref();
const offlineOpen = ref(false), applicationView = ref('applications'), offlineRefresh = ref(0), offlineCount = ref();
const offlinePanel = ref(), offlineHistory = ref();
function offlineChanged() { offlineRefresh.value++; load(); }
function offlineRecorded() { applicationView.value = 'offline'; offlineRefresh.value++; }
function offlineSubmitted() { applicationView.value = 'offline'; offlineChanged(); nextTick(() => offlineHistory.value?.showLatest()); }
function openOfflineReview(row) { offlinePanel.value?.openDetail(row); }
function openMailIntake() {
    const id = String(route.query.offlineId || '');
    if (props.kind === 'applications' && /^\d+$/.test(id)) {
        applicationView.value = 'offline';
        nextTick(() => offlinePanel.value?.openDetail({ id }));
    }
}
const aiGenerating = ref(false);
const props = __props, route = useRoute(), router = useRouter(), menu = String(route.meta.menuId), service = useDataService(menu), { width } = useWindowSize();
watch(() => route.query.offlineId, openMailIntake);
const data = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 }), conditionFC = ref(FormConfig.fromRows([])), actionFC = ref(FormConfig.fromRows([])), lookup = ref({}), loading = ref(false), error = ref(''), busy = ref(false);
const confirmationOpen = ref(false), confirmationProposal = ref();
const meetingOpen = ref(false), meetingAppointment = ref();
const meetingError = ref('');
let meetingRequest = 0, meetingRefreshPending = false;
watch(meetingOpen, () => { meetingRequest++; meetingError.value = ''; });
async function refreshMeeting() {
    if (!meetingOpen.value || !meetingAppointment.value?.id || meetingRefreshPending)
        return;
    const id = meetingAppointment.value.id, request = meetingRequest;
    meetingRefreshPending = true;
    try {
        const record = payload(await service.button('detail').query({ 'recruitment.appointmentDetail': { id, kind: 'appointment' } }), 'recruitment.appointmentDetail');
        if (meetingOpen.value && request === meetingRequest && meetingAppointment.value?.id === id) {
            meetingAppointment.value = record;
            meetingError.value = '';
        }
    }
    catch (e) {
        if (meetingOpen.value && request === meetingRequest)
            meetingError.value = e.message || '会议状态刷新失败，请重试';
    }
    finally {
        meetingRefreshPending = false;
    }
}
const detailOpen = ref(false), detail = ref(), modal = ref(false), form = ref({}), currentButton = ref({}), selected = ref({}), formRef = ref(), actionRules = ref({});
const actionResume = ref();
const actionScreenings = ref([]);
const actionScoring = ref(), scoreAdjustment = ref(emptyAdjustment());
async function scoreChanged() { await Promise.all([load(), refreshDetail()]); }
const detailResume = computed(() => detail.value?.snapshot?.assetId ? { ...detail.value.snapshot, pageOrder: detail.value.pageOrder } : detail.value?.resumeSnapshot);
async function loadActionResume(row) {
    if (!(props.kind === 'applications' && ['audit', 'decide'].includes(String(currentButton.value.buttonId)) || props.kind === 'interviews' && currentButton.value.buttonId === 'review'))
        return;
    const target = targetByButton.detail;
    busy.value = true;
    try {
        const record = payload(await service.button('detail').query({ [`recruitment.${target}`]: { id: row.id } }), `recruitment.${target}`);
        actionResume.value = record.snapshot || record.resumeSnapshot;
        if (props.kind === 'applications' && currentButton.value.buttonId === 'audit') {
            actionScreenings.value = record.ai || [];
            actionScoring.value = record.screeningScore;
            selected.value = record;
        }
    }
    finally {
        busy.value = false;
    }
}
const applicationSorts = ref([]);
function changeApplicationSort(sorts) { applicationSorts.value = sorts; void load(true); }
const bindingCodeEnabled = computed(() => lookup.value.candidateIdentityProvider === 'wechat_mp');
const visibleColumns = computed(() => (data.value.columns || []).filter(column => props.kind !== 'applications' || column.field !== 'bindingCode' || bindingCodeEnabled.value));
const ds = `recruitment.${props.kind}`, tableConfig = computed(() => ({ columns: [...visibleColumns.value, ...(props.kind === 'appointments' ? [{ field: 'appointmentActions', title: '操作', slot: 'appointmentActions', width: 240, fixed: 'right', visible: true }] : [])], multiSelect: false, opsWidth: 300, rowConfig: { drag: false } }));
const reminderRecord = ref();
function allowed(button, row) {
    const id = String(button.buttonId), state = String(row.state);
    if (props.kind === 'applications') {
        if(button.isHiddenButton)return false;
        if(id==='arrangeInterview')return row.canSchedule===true;
        if (id === 'offlineRevoke')
            return false;
        if (id === 'offlineCode')
            return bindingCodeEnabled.value && canGenerateBindingCode(row);
        if (id === 'createOffer')
            return ['interview_passed', 'decision_pending', 'offer_pending'].includes(state) && !row.currentOfferId;
        if (id === 'offerDetail')
            return !!row.currentOfferId;
        if (id === 'screen')
            return ['screening_pending', 'screening_manual'].includes(state) && !['pending', 'running', 'retry_wait', 'unknown'].includes(String(row.screenState));
        if (['recommend','interests'].includes(id))
            return canRecommendJobs(state, row.screenState, row.ai, row.latestConclusion);
        if (id === 'audit')
            return ['screening_pending', 'screening_manual'].includes(state) && !['pending', 'running', 'retry_wait'].includes(String(row.screenState));
        if (id === 'retry')
            return false;
        if (id === 'invite')
            return state === 'waiting_first';
        if (id === 'close')
            return !['closed', 'withdrawn', 'hired', 'not_hired', 'offer_accepted'].includes(state);
        if (id === 'decide')
            return ['decision_pending', 'interview_passed'].includes(state);
    }
    if (props.kind === 'interviews') {
        if (['prepareQuestions', 'generateQuestions'].includes(id))
            return ['await_provider', 'ready'].includes(state);
        if (id === 'review')
            return ['complete_record', 'technical_interrupted'].includes(state);
        if (id === 'retry')
            return state === 'complete_record';
    }
    if (props.kind === 'appointments' && id === 'remind')
        return row.canRemind === true;
    if (props.kind === 'appointments') {
        if (id === 'registerConfirmation')
            return row.recordKind === 'proposal' && (row.canResendCandidateConfirmation === true || ['awaiting_interviewer', 'awaiting_candidate'].includes(state) && (!row.expiresAt || new Date(String(row.expiresAt)).getTime() > Date.now()));
        if (row.recordKind === 'proposal')
            return id === 'detail' || id === 'cancel' && (['awaiting_interviewer', 'awaiting_candidate'].includes(state) || state === 'declined' && !!row.feedbackType);
        if (id === 'fallback')
            return row.mode !== 'human' && ['confirmed', 'proposed'].includes(state);
        if (id === 'confirm')
            return state === 'proposed' && Number(row.roundNo) === 2;
        if (['meeting', 'complete'].includes(id))
            return state === 'confirmed' && row.mode === 'human';
        if (id === 'noShow')
            return state === 'confirmed';
        if (id === 'reschedule')
            return state === 'confirmed';
        if (id === 'cancel')
            return ['proposed', 'confirmed'].includes(state);
    }
    if (props.kind === 'evaluations' && ['save', 'submit'].includes(id))
        return state === 'draft';
    if (props.kind === 'policies' && id === 'publishPolicy')
        return state === 'draft' && row.kind === 'job';
    if (props.kind === 'policies' && id === 'publishNotice')
        return state === 'draft' && ['privacy', 'capture', 'rtc_capture'].includes(String(row.kind));
    if (props.kind === 'notifications' && id === 'reconcile')
        return state === 'unknown';
    if (props.kind === 'notifications' && id === 'retry')
        return ['blocked', 'failed', 'retry_wait'].includes(state);
    return true;
}
const appointmentActionOrder = { detail: 0, remind: 1 };
const operations = computed(() => {
    const config = data.value.buttonConfig;
    const result = {
        ...config,
        filter: allowed,
        buttonTransform: (button, row) => props.kind === 'appointments' && button.buttonId === 'registerConfirmation' && row.canResendCandidateConfirmation === true ? { ...button, label: '重新发送确认' } : button,
    };
    if (props.kind === 'applications')
        return { ...result, btns: orderApplicationActions(config?.btns), more: { ...config?.more, max: 4 } };
    if (props.kind === 'appointments') {
        const priority = entry => appointmentActionOrder[entry.btn?.buttonId] ?? 2;
        return { ...result, btns: [...(config?.btns || [])].sort((first, second) => priority(first) - priority(second)) };
    }
    return result;
});
const labels = { offer_pending: '待发Offer', offer_sent: 'Offer待回复', offer_accepted: '已接受Offer（待入职）', offer_declined: 'Offer已拒绝', offer_expired: 'Offer已过期', offer_revoked: 'Offer已撤销', awaiting_interviewer: '待面试官确认', awaiting_candidate: '待应聘者确认', declined: '面试官已拒绝安排', resume_pending: '简历解析中', resume_manual: '简历待人工处理', screening_pending: '待初筛', screening_manual: '待初筛复核', first_manual_pending: '待人工初面排期', human: '人工', digital: '数字人', waiting_first: '待初面预约', first_scheduled: '初面已预约', first_active: '初面进行中', first_evaluation: '人工初面待评价', first_review: '初面待复核', waiting_second: '待二面排期', second_scheduled: '二面已预约', second_evaluation: '待二面评价', decision_pending: '待录用确认', hired: '已录用', not_hired: '未录用', withdrawn: '已撤回', closed: '已关闭', await_provider: '等待数字人服务', ready: '题目就绪', active: '进行中', finish_requested: '等待最终记录', complete_record: '记录完整', technical_interrupted: '技术中断', reviewed: '已复核', proposed: '待双方确认', confirmed: '双方已确认', cancelled: '已取消', replaced: '已改期替换', no_show: '人工核实未参加', expired: '已过期', completed: '已完成', draft: '草稿', submitted: '已提交', published: '已发布', pending: '等待执行', running: '执行中', accepted_after_cancel: '业务变化后已受理', accepted: '渠道已受理', succeeded: '站内可见', needs_review: '报告待核验', blocked: '未就绪', failed: '失败', retry_wait: '待重试', unknown: '结果未知', in_app: '站内', wechat: '公众号', sms: '短信', wecom: '企业微信', candidate: '候选人', employee: '面试官', resource: '面试资源', manual_ready: '已人工核实', unprepared: '待准备', privacy: '招聘告知', rtc_capture: '系统视频面试采集与转写告知', capture: '面试采集告知', job: '岗位量表', hire: '建议录用', reject: '拒绝', pass: '通过', auto_ready: '自动生成就绪', hold: '待议', reserve: '储备', next_round: '安排再次面试' };
function stamp(value) {
    if (!value)
        return '—';
    const str = String(value).replace(' ', 'T'), date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(str) ? str : str + 'Z');
    return isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function roundName(n) { return { 1: '初面', 2: '二面', 3: '三面' }[String(n)] || `第${n}轮面试`; }
function applicationLabel(row) {
    const screening = screeningStageLabel(row.state, row.screenState, row.ai);
    if (screening)
        return screening;
    if (row.state === 'decision_pending' && row.latestConclusion === 'reserve')
        return '储备（待HR决定）';
    const n = roundName(row.currentRoundNo || 1);
    return { waiting_interview: `待${n}安排`, interview_confirming: `${n}待确认`, interview_scheduled: `${n}已预约`, interview_active: `${n}进行中`, interview_evaluation: `${n}待评价`, interview_passed: `${n}通过` }[String(row.state)] || (row.state === 'closed' && row.latestConclusion === 'reject' ? `${n}被拒绝` : labels[String(row.state)] || row.state);
}
function cellClass(row, column) {
    if (props.kind === 'appointments') {
        if (column.field === 'meetingState') return row.arrangementSubmitted === true ? 'appointment-status--success' : row.arrangementSubmitted === false || row.recordKind === 'proposal' ? 'appointment-status--danger' : undefined;
        if (column.field === 'state') {
            if (row.state === 'declined' && row.feedbackType) return 'appointment-status--warning';
            if (['proposed', 'awaiting_interviewer', 'awaiting_candidate'].includes(String(row.state))) return 'appointment-status--danger';
            if (row.state === 'confirmed') return 'appointment-status--success';
        }
    }
    if (props.kind !== 'applications' || column.field !== 'state')
        return;
    const state = String(row.state);
    const label = applicationLabel(row);
    if (/^待.*(?:安排|排期|预约)$/.test(String(label))) return 'application-stage--rejected';
    if (String(label).endsWith('待确认') || ['待初筛复核', '初筛待复核'].includes(String(label))) return 'application-stage--warning';
    if (state === 'first_scheduled' || state === 'interview_scheduled' && Number(row.currentRoundNo || 1) === 1) return;
    if (['not_hired', 'offer_declined'].includes(state) || state === 'closed' && row.latestConclusion === 'reject')
        return 'application-stage--rejected';
    if (['interview_scheduled', 'second_scheduled', 'offer_accepted', 'hired'].includes(state))
        return 'application-stage--positive';
}
function cell(row, column) {
    if (props.kind === 'appointments' && column.field === 'state' && row.confirmationTimedOut)
        return row.confirmationTimedOut === 'awaiting_interviewer' ? '面试官确认超时' : '应聘者确认超时';
    if(['startAt','endAt'].includes(column.field))return interviewTime(row[column.field]);if(props.kind==='appointments'&&column.field==='meetingState')return row.arrangementSubmitted===true?`已安排（${row.meetingMode==='offline'?'线下':'线上'}）`:row.arrangementSubmitted===false||row.recordKind==='proposal'?'待准备':'—';if(props.kind==='applications'&&column.field==='sourceType')return ({offline:'线下收录',email:'邮箱采集',wechat:'公众号投递'})[String(row.sourceType)]||'—';
    if (props.kind === 'applications' && column.field === 'bindingCode') {
        if (row.offlineState === 'claimed')
            return '已绑定';
        if (row.bindingCode)
            return row.bindingCode;
        if (canGenerateBindingCode(row) && row.claimExpiresAt) {
            const expires = String(row.claimExpiresAt).replace(' ', 'T');
            return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(expires) ? expires : expires + 'Z').getTime() <= Date.now() ? '已过期' : '待重新生成';
        }
        return '—';
    }
    if (props.kind === 'appointments' && column.field === 'state' && row.feedbackType)
        return row.state === 'declined' ? '面试官反馈，待HR处理' : row.state === 'cancelled' ? '反馈已处理' : labels[row.state] || row.state;
    if (column.field === 'score' && ['evaluations','appointments'].includes(props.kind))
        return row.score == null ? '—' : `${(Number(row.score) / 10).toFixed(1)} / 10分`;
    if (column.field === 'roundNo')
        return roundName(row.roundNo);
    if (column.field === 'state' && props.kind === 'applications')
        return applicationLabel(row);
    const value = row[column.field];
    if (column.field === 'screenState')
        return !value ? '未初筛' : { pending: '等待执行', running: '初筛中', succeeded: '已完成', needs_review: '已完成，待核验', blocked: '未完成，待配置', failed: '未完成', unknown: '结果待核查', cancelled: '已取消' }[String(value)] || value;
    return /Time|At$/.test(column.field) ? stamp(value) : value === null || value === undefined || value === '' ? '—' : labels[String(value)] ?? value;
}
function payload(response, key) { const value = rawDataset(response, key); return value?.data ?? value; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    loading.value = true;
    error.value = '';
    try {
        const res = await service.button('search').query({ [ds]: { ...condition.value, ...page.value, ...(props.kind === 'applications' ? { sorts: applicationSorts.value } : {}), requireConfig: Constant.RequireAllConfig }, 'recruitment.options': {} });
        data.value = resolveDataset(res, ds);
        conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
        lookup.value = payload(res, 'recruitment.options') || {};
    }
    catch (e) {
        error.value = e.message || '列表加载失败，请刷新重试';
    }
    finally {
        loading.value = false;
        void loadOfflineCount();
    }
}
let offlineCountRequest = 0;
async function loadOfflineCount() {
    if (props.kind !== 'applications' || applicationView.value === 'offline')
        return;
    const request = ++offlineCountRequest;
    try {
        const response = await service.button('offlineList').query({ 'offline.list': { page: 1, pageSize: 1 } });
        if (request === offlineCountRequest && applicationView.value === 'applications')
            offlineCount.value = Number(rawDataset(response, 'offline.list')?.pageInfo?.count ?? 0);
    }
    catch {
        if (request === offlineCountRequest && applicationView.value === 'applications')
            offlineCount.value = undefined;
    }
}
watch(applicationView, () => { offlineCountRequest++; });
provide(refreshBusinessKey, refresh);
async function showInterests(row,choose=false){
 if(busy.value)return;busy.value=true
 try{const target=choose?'prepare':'people',button=choose?'arrangeInterview':'interests';const result=payload(await service.button(button).query({['interviewInterest.'+target]:{id:row.id}}),'interviewInterest.'+target);interestApplication.value=row;interestPeople.value=choose?result.people:result;interestChoose.value=choose;if(choose&&!interestPeople.value.length)await chooseInterviewer();else interestOpen.value=true}catch(cause){ElMessage.error(cause instanceof Error?cause.message:'意愿读取失败');void load()}finally{busy.value=false}
}
async function chooseInterviewer(person){
 const app=interestApplication.value;if(!app)return
 interestOpen.value=false
 await router.push({path:'/recruitment/appointments',query:{action:'create',applicationRecordId:String(app.id),...(person?{interviewerEmployeeId:String(person.employeeId)}:{})}})
}
let entryRequest=0
async function openScheduleEntry(){
 if(props.kind!=='appointments'||route.query.action!=='create')return
 const targetPath=route.path,token=++entryRequest,input=scheduleEntry(route.query),query=consumedScheduleQuery(route.query)
 plannerOpen.value=false;plannerAppointment.value=undefined;plannerEntry.value=undefined
 await router.replace({path:route.path,query})
 if(!input){ElMessage.error('面试安排参数无效，请从投递管理重新进入');return}
 try{const entry=payload(await service.button('plan').query({'schedule.entryContext':input}),'schedule.entryContext');if(token===entryRequest&&route.path===targetPath){plannerEntry.value=entry;plannerOpen.value=true}}catch(cause){ElMessage.error(cause instanceof Error?cause.message:'投递状态已变化，请刷新查看')}
}
onBeforeUnmount(()=>{entryRequest++})
watch(()=>[route.path,route.query.action,route.query.applicationRecordId,route.query.interviewerEmployeeId],()=>{void openScheduleEntry()})
const targetByButton = { detail: { applications: 'detail', interviews: 'interviewDetail', appointments: 'appointmentDetail', evaluations: 'evaluationDetail', policies: 'policyDetail', notifications: 'taskDetail' }[props.kind] || 'detail', screen: 'runScreen', audit: 'screen', invite: 'invite', retry: 'retry', close: 'close', decide: 'decide', review: 'review', prepareQuestions: 'prepareQuestions', generateQuestions: 'generateQuestions', plan: 'plan', confirm: 'confirm', cancel: 'cancel', reschedule: 'reschedule', meeting: 'meeting', complete: 'complete', availability: 'availability', save: 'evaluate', submit: 'submitEvaluation', savePolicy: 'savePolicy', publishPolicy: 'publishPolicy', status: 'status', retryTask: 'retryTask', saveNotice: 'saveNotice', publishNotice: 'publishNotice', respondPrivacy: 'respondPrivacy', reconcile: 'reconcileTask', noShow: 'noShow' };
async function queryDetail(row) { const target = targetByButton.detail; detail.value = payload(await service.button('detail').query({ [`recruitment.${target}`]: { id: row.id, ...(props.kind === 'appointments' ? { kind: row.recordKind || 'appointment' } : {}) } }), `recruitment.${target}`); detailOpen.value = true; }
const applicationDetail = ref();
const detailRefreshing = ref(false);
async function refreshDetail(silent = false) {
    if (!detail.value?.id || detailRefreshing.value)
        return;
    const id = detail.value.id;
    detailRefreshing.value = true;
    try {
        const next = payload(await service.button('detail').query({ 'recruitment.detail': { id } }), 'recruitment.detail');
        if (detailOpen.value && String(detail.value?.id) === String(id))
            detail.value = next;
    }
    catch (e) {
        if (silent !== true) ElMessage.error(e.message || '详情刷新失败');
    }
    finally {
        detailRefreshing.value = false;
    }
}
// The call stream updates independently of the application snapshot.
let resumeRefreshTimer
function stopResumeRefresh(){if(resumeRefreshTimer)clearInterval(resumeRefreshTimer);resumeRefreshTimer=undefined}
watch(()=>[props.kind,detailOpen.value,detail.value?.id,detail.value?.state],()=>{
 stopResumeRefresh()
 if(props.kind==='applications'&&detailOpen.value&&detail.value?.id&&detail.value.state==='resume_pending'){
  resumeRefreshTimer=setInterval(()=>{void refreshDetail(true)},2000)
 }
},{flush:'sync'})
onBeforeUnmount(stopResumeRefresh)
async function action(button, row = {}) {
    if(props.kind==='applications'&&['interests','arrangeInterview'].includes(String(button.buttonId))){await showInterests(row,button.buttonId==='arrangeInterview');return}
    if (props.kind === 'applications' && button.buttonId === 'recommend') {
        openRecommendation(row);
        return;
    }
    if (props.kind === 'applications' && button.buttonId === 'offlineCode') {
        if (!bindingCodeEnabled.value) return;
        if (busy.value || !canGenerateBindingCode(row))
            return;
        try {
            await ElMessageBox.confirm('绑定码有效期为48小时，生成后可在列表查看并人工提供给应聘者；重新生成后旧码失效。', '生成绑定码', { confirmButtonText: '生成绑定码', cancelButtonText: '取消' });
        }
        catch {
            return;
        }
        busy.value = true;
        try {
            await service.button('offlineCode').exec({ 'offline.code': { id: row.offlineResumeId, expectedRevision: row.offlineRevision, hours: 48 } });
            ElMessage.success('绑定码已生成，请在列表查看');
            await load();
        }
        catch (e) {
            ElMessage.error(e instanceof Error ? e.message : '绑定码生成失败');
            await load();
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (props.kind === 'applications' && button.buttonId === 'createOffer') {
        try {
            const res = await service.button('createOffer').exec({ 'offer.save': { applicationRecordId: row.id, expectedApplicationRevision: row.revision, data: {} } });
            const saved = payload(res, 'offer.save');
            await router.push({ path: '/recruitment/offers', query: { offerId: String(saved.id) } });
        }
        catch (e) {
            ElMessage.error(e instanceof Error ? e.message : 'Offer创建失败');
        }
        return;
    }
    if (props.kind === 'applications' && button.buttonId === 'offerDetail') {
        await router.push({ path: '/recruitment/offers', query: { offerId: String(row.currentOfferId) } });
        return;
    }
    if (button.buttonId === 'offlineList') {
        offlineOpen.value = true;
        return;
    }
    if (props.kind === 'applications' && button.buttonId === 'screen') {
        try {
            await ElMessageBox.confirm('按当前投递简历和岗位要求调用智能体评分，结果仅供人工复核参考。', '提交初筛', { confirmButtonText: '开始初筛', cancelButtonText: '取消' });
            await service.button('screen').exec({ 'recruitment.runScreen': { id: row.id, expectedRevision: row.revision } });
            ElMessage.success('初筛任务已提交，可展开查看智能体输出');
            await load();
            await queryDetail(row);
        }
        catch (e) {
            if (e instanceof Error)
                ElMessage.error(e.message);
        }
        return;
    }
    if (props.kind === 'appointments' && button.buttonId === 'remind') { reminderRecord.value = row; return; }
    if (props.kind === 'appointments' && button.buttonId === 'registerConfirmation') {
        if (busy.value) return;
        if (row.canResendCandidateConfirmation === true) {
            busy.value = true;
            try {
                await service.button('registerConfirmation').exec({ 'schedule.registerConfirmation': { id: row.id, expectedRevision: row.revision, action: 'resend' } });
                ElMessage.success('已重新发送确认，等待应聘者选择原面试官已确认的时段');
                await load();
                if (detailOpen.value) await refreshDetail();
            } catch (e) { ElMessage.error(e.message || '重新发送失败，请刷新后重试'); }
            finally { busy.value = false; }
            return;
        }
        if (busy.value)
            return;
        busy.value = true;
        try {
            confirmationProposal.value = payload(await service.button('detail').query({ 'recruitment.appointmentDetail': { id: row.id, kind: 'proposal' } }), 'recruitment.appointmentDetail');
            confirmationOpen.value = true;
        }
        catch (e) {
            ElMessage.error(e.message || '确认进度读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (props.kind === 'appointments' && row.recordKind === 'proposal' && button.buttonId === 'cancel') {
        const feedback = row.state === 'declined' && !!(row.feedbackType || row.staffResponse?.type);
        let reason = '';
        try {
            reason = (await ElMessageBox.prompt(feedback ? '填写处理意见。确认后结束本次方案，可重新安排面试；已有正式预约的改期方案将保留原预约。' : '填写取消原因', feedback ? '处理面试官反馈' : '取消面试排期', { inputValidator: (v) => !!v?.trim() || '请填写原因' })).value;
        }
        catch {
            return;
        }
        try {
            await service.button('cancelProposal').exec({ 'schedule.cancel': { id: row.id, expectedRevision: row.revision, reason } });
            detailOpen.value = false;
            await load();
            if (feedback)
                ElMessage.success('反馈已处理，可在面试安排中新建面试或返回投递管理继续处理');
        }
        catch (e) {
            ElMessage.error(e.message || '处理失败');
        }
        return;
    }
    if (props.kind === 'appointments' && button.buttonId === 'meeting') {
        busy.value = true;
        try {
            meetingAppointment.value = payload(await service.button('detail').query({ 'recruitment.appointmentDetail': { id: row.id, kind: 'appointment' } }), 'recruitment.appointmentDetail');
            meetingOpen.value = true;
        }
        catch (e) {
            ElMessage.error(e.message || '会议信息读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (props.kind === 'appointments' && button.buttonId === 'plan') {
        plannerEntry.value=undefined;
        plannerAppointment.value = undefined;
        plannerOpen.value = true;
        return;
    }
    if (props.kind === 'appointments' && button.buttonId === 'reschedule') {
        plannerEntry.value=undefined;
        plannerAppointment.value = row;
        plannerOpen.value = true;
        return;
    }
    if (props.kind === 'appointments' && button.buttonId === 'fallback') {
        try {
            const answer = await ElMessageBox.prompt('说明数字人不可用及转人工原因。原预约将取消，双方须重新确认人工时间；进行中的会话需先核实技术终止。', '转人工初面', { inputValidator: (text) => text?.trim().length >= 5 || '请填写至少5字的原因' });
            await service.button('fallback').exec({ 'schedule.fallback': { id: row.id, expectedRevision: row.revision, reason: answer.value } });
            await load();
            plannerAppointment.value = undefined;
            plannerOpen.value = true;
        }
        catch (e) {
            if (e instanceof Error)
                ElMessage.error(e.message);
        }
        return;
    }
    if (busy.value)
        return;
    currentButton.value = button;
    selected.value = row;
    actionResume.value = undefined;
    actionScreenings.value = [];
    actionScoring.value = undefined;
    scoreAdjustment.value = emptyAdjustment();
    if (button.buttonId === 'detail') {
        busy.value = true;
        try {
            await queryDetail(row);
        }
        catch (e) {
            ElMessage.error(e.message || '详情读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (button.buttonId === 'status') {
        busy.value = true;
        try {
            detail.value = payload(await service.button('status').query({ 'recruitment.status': {} }), 'recruitment.status');
            detailOpen.value = true;
        }
        catch (e) {
            ElMessage.error(e.message || '读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (button.buttonId === 'privacyRequests') {
        busy.value = true;
        try {
            detail.value = { privacyRequests: payload(await service.button('privacyRequests').query({ 'recruitment.privacyRequests': {} }), 'recruitment.privacyRequests') };
            detailOpen.value = true;
        }
        catch (e) {
            ElMessage.error(e.message || '读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    if (props.kind === 'evaluations' && ['save', 'submit'].includes(String(button.buttonId))) {
        busy.value = true;
        try {
            const record = payload(await service.button('detail').query({ 'recruitment.evaluationDetail': { id: row.id } }), 'recruitment.evaluationDetail');
            selected.value = record;
            actionResume.value = record.snapshot;
            form.value = evaluationForm(record, record);
            modal.value = true;
        }
        catch (e) {
            ElMessage.error(e.message || '评价读取失败');
        }
        finally {
            busy.value = false;
        }
        return;
    }
    const groups = (data.value.formConfig || []).filter((g) => g.group === button.buttonId);
    if (groups.length) {
        form.value = { ...(['save', 'submit'].includes(button.buttonId) ? { score: row.score == null ? null : Number(row.score) / 10, recommendation: row.recommendation, content: row.content } : {}), ...(['savePolicy'].includes(button.buttonId) ? { threshold: 80, professionalWeight: 35, practiceWeight: 30, problemWeight: 20, communicationWeight: 15, approved: false } : {}), ...(['availability'].includes(button.buttonId) ? { purpose: 'first' } : {}), ...(['saveNotice'].includes(button.buttonId) ? { kind: 'privacy', developmentOnly: true, approved: false } : {}) };
        const models = groups.flatMap((g) => g.formItems || []).map((item) => item.model);
        actionRules.value = Object.fromEntries(models.map((model) => [model, data.value.ruleConfig?.[`${button.buttonId}.${model}`] || []]));
        actionFC.value = FormConfig.fromRows(groups.map((g) => ({ ...g, group: undefined })));
        for (const [id, values] of [['jobId', lookup.value.jobs], ['applicationId', lookup.value.applications], ['employeeId', lookup.value.employees]])
            actionFC.value.modify({ id, options: values || [] });
        try {
            await loadActionResume(row);
            modal.value = true;
        }
        catch (e) {
            ElMessage.error(e instanceof Error ? e.message : '简历信息读取失败，请重试');
        }
        return;
    }
    form.value = {};
    try {
        await ElMessageBox.confirm(`确认${button.label || '执行此操作'}？`, '确认操作', { confirmButtonText: '确认', cancelButtonText: '取消' });
    }
    catch {
        return;
    }
    await execute();
}
async function execute() {
    if (busy.value || aiGenerating.value)
        return;
    if (modal.value) {
        if (props.kind === 'evaluations') {
            const issue = evaluationError(form.value, currentButton.value.buttonId === 'submit');
            if (issue) {
                ElMessage.error(issue);
                return;
            }
        }
        else {
            try {
                if (!await formRef.value?.validate())
                    return;
            }
            catch {
                return;
            }
        }
    }
    busy.value = true;
    try {
        const button = String(currentButton.value.buttonId), target = targetByButton[button];
        if (!target)
            throw new Error('操作未配置');
        const scoreReview = props.kind === 'applications' && button === 'audit';
        if (scoreReview && scoreAdjustment.value.enabled) {
            if (!actionScoring.value?.canAdjust)
                throw new Error(actionScoring.value?.lockedReason || '当前不能改分');
            const issue = adjustmentError(scoreAdjustment.value, actionScoring.value?.finalScore);
            if (issue)
                throw new Error(issue);
        }
        const input = { ...form.value, ...(scoreReview ? adjustmentInput(scoreAdjustment.value) : {}) };
        delete input.reasonPreset;
        if (button === 'audit' && input.decision === 'reject' && !String(input.reason || '').trim())
            throw new Error('拒绝时请填写原因');
        if (selected.value.id)
            input.id = selected.value.id;
        if (selected.value.revision && !['retry', 'retryTask', 'detail', 'status'].includes(button))
            input.expectedRevision = selected.value.revision;
        for (const field of ['startAt', 'endAt'])
            if (input[field])
                input[field] = new Date(String(input[field])).toISOString();
        await service.button(button).exec({ [`recruitment.${target}`]: input });
        if (props.kind === 'interviews' && ['generateQuestions', 'prepareQuestions', 'retry', 'review'].includes(button) && selected.value.id)
            await queryDetail(selected.value);
        ElMessage.success('操作已保存，外部发送状态请查看任务记录');
        modal.value = false;
        form.value = {};
        selected.value = {};
        await load();
        if (scoreReview && detailOpen.value)
            await refreshDetail();
    }
    catch (e) {
        ElMessage.error(e.message || '操作失败');
    }
    finally {
        busy.value = false;
    }
}
async function confirmationChanged(result) {
    await load();
    if (detailOpen.value)
        await queryDetail({ id: result.appointmentId || result.proposalId, recordKind: result.appointmentId ? 'appointment' : 'proposal' });
}
async function download(assetId) {
    busy.value = true;
    try {
        const res = await service.button('download').query({ 'recruitment.download': { assetId } });
        const permit = payload(res, 'recruitment.download');
        const response = await axios.get(import.meta.env.VITE_APP_BUSI_HOST + permit.path, { headers: { 'X-HR-Asset-Ticket': permit.ticket }, responseType: 'blob' });
        if (response.data.type.includes('json'))
            throw new Error(JSON.parse(await response.data.text()).msg);
        const url = URL.createObjectURL(response.data), a = document.createElement('a');
        a.href = url;
        a.download = permit.fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    catch (e) {
        ElMessage.error(e.message || '文件不可用');
    }
    finally {
        busy.value = false;
    }
}
async function calendarAction(reconcile = false) {
    const record = detail.value?.calendar;
    if (!record)
        return;
    try {
        let externalId = '';
        if (reconcile) {
            const answer = await ElMessageBox.prompt('从企微应用日历核查该任务后填写日程ID，服务端将核对唯一业务标识。', '核查企微日程');
            externalId = answer.value;
        }
        await service.button(reconcile ? 'calendarReconcile' : 'calendarRetry').exec({ [reconcile ? 'schedule.calendarReconcile' : 'schedule.calendarRetry']: { id: record.id, ...(reconcile ? { externalId } : { expectedAttempts: record.attempts }) } });
        await queryDetail(detail.value);
    }
    catch (e) {
        if (e instanceof Error)
            ElMessage.error(e.message);
    }
}
watch(() => route.query.recordId, (id, old) => {
    if (id !== old && /^\d+$/.test(String(id)))
        queryDetail({ id: String(id) }).catch((e) => ElMessage.error(e.message || '详情加载失败'));
});
let activatedOnce = false;
onActivated(() => {
    if (activatedOnce)
        load();
    activatedOnce = true;
});
watch(() => form.value.reasonPreset, value => {
    if (props.kind === 'applications' && currentButton.value.buttonId === 'audit' && value)
        form.value.reason = String(value);
});
watch(() => form.value.decision, value => {
    if (props.kind === 'applications' && currentButton.value.buttonId === 'audit' && value === 'reject' && !String(form.value.reason || '').trim()) {
        const group = (data.value.formConfig || []).find((g) => g.group === 'audit');
        const preset = group?.formItems?.find((item) => item.model === 'reasonPreset')?.options?.[0]?.value;
        if (preset) {
            form.value.reasonPreset = preset;
            form.value.reason = preset;
        }
    }
});
function refresh() { load(); offlineHistory.value?.reload(); }
onMounted(() => {
    load().then(() => {
        void openScheduleEntry();
        openMailIntake();
        if (route.query.recordId && /^\d+$/.test(String(route.query.recordId)))
            queryDetail({ id: String(route.query.recordId) }).catch((e) => ElMessage.error(e.message || '详情加载失败'));
    });
    window.addEventListener('hr:refresh-page', refresh);
});
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', refresh));
return { reminderRecord,plannerEntry,interestOpen,interestPeople,interestChoose,showInterests,chooseInterviewer,bindingCodeEnabled, visibleColumns,recommendationOpen,recommendationApplication,openRecommendation,recommendationChanged,plannerOpen,plannerAppointment,offlineOpen,applicationView,offlineRefresh,offlineCount,offlinePanel,offlineHistory,offlineChanged,offlineRecorded,offlineSubmitted,openOfflineReview,openMailIntake,aiGenerating,props,route,router,menu,service,width,data,condition,page,conditionFC,actionFC,lookup,loading,error,busy,confirmationOpen,confirmationProposal,meetingOpen,meetingAppointment,meetingError,meetingRequest,meetingRefreshPending,refreshMeeting,detailOpen,detail,modal,form,currentButton,selected,formRef,actionRules,actionResume,actionScreenings,actionScoring,scoreAdjustment,scoreChanged,detailResume,loadActionResume,applicationSorts,changeApplicationSort,ds,tableConfig,allowed,operations,labels,stamp,roundName,applicationLabel,cellClass,cell,payload,load,offlineCountRequest,loadOfflineCount,targetByButton,queryDetail,applicationDetail,detailRefreshing,refreshDetail,action,execute,confirmationChanged,download,calendarAction,activatedOnce,refresh};
}
