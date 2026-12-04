import {interviewTime,interviewTimestamp} from '@native/domain/interviewTime';
// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onMounted, onActivated, provide, ref } from "vue";
import { useWindowSize } from "@vueuse/core";
import { FormConfig } from "@native/logic/framework";
import { refreshBusinessKey } from "@native/logic/presentation";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { evaluationForm, evaluationError } from "@native/logic/views/recruitment/evaluationTemplate";
export function useBusinessState(__props={},__emit=()=>{}) {
const service = useDataService('interviewTaskList'), tasks = ref({ rows: [], total: 0 }), error = ref(''), busy = ref(false), detailOpen = ref(false), evaluationOpen = ref(false), detail = ref(), kind = ref('proposal'), timeSelector = ref(), evaluation = ref({});
const aiGenerating = ref(false);
const responseOpen = ref(false), responseType = ref('reject');
const labels = { transfer_pending:'转交待确认',addition_pending:'添加待确认',transferred:'已转交',transfer_declined:'拒绝转交申请',addition_declined:'拒绝添加申请',withdrawn:'已撤回', awaiting_interviewer: '待提供面试时段', awaiting_candidate: '待应聘者选定', booked: '已生成邀约', declined: '本次无法参加', returned_reject: '已拒绝，待HR处理', returned_recommend: '已建议他人，待HR处理', candidate_confirmation_timeout: '应聘者确认超时', interviewer_confirmation_timeout: '面试官提交时段超时', expired: '邀请已失效', cancelled: '已取消', confirmed: '待面试', completed: '已完成', proposed: '待双方确认', replaced: '已改期', no_show: '未参加', awaiting_evaluation: '待评价', evaluated: '已评价', draft: '评价待提交', submitted: '评价已提交' };
function value(res, key) { const d = dataset(res, key); return d?.data ?? d; }
const { width } = useWindowSize(), condition = ref({}), conditionKey = ref(0), page = ref({ page: 1, pageSize: 20 });
const conditionFC = FormConfig.fromRows([{ formItems: [
            { id: 'keyword', model: 'keyword', type: 'ZZInput', span: 24, attrs: { label: '搜索关键词', placeholder: '候选人姓名或职位' } },
            { id: 'state', model: 'state', type: 'ZZSelect', span: 24, attrs: { label: '任务状态', placeholder: '全部状态', clearable: true, filterable: true }, options: ['transfer_pending','addition_pending','transferred','transfer_declined','addition_declined','awaiting_interviewer', 'awaiting_candidate', 'proposed', 'confirmed', 'awaiting_evaluation', 'evaluated', 'returned_reject', 'returned_recommend', 'declined', 'cancelled', 'candidate_confirmation_timeout', 'interviewer_confirmation_timeout', 'replaced', 'no_show'].map(value => ({ label: labels[value], value })) },
            { id: 'roundNo', model: 'roundNo', type: 'ZZInput', span: 24, attrs: { label: '面试轮次', placeholder: '如：1（初面）、2（二面）、3（三面）' } },
  {id:'showAll',model:'showAll',type:'ZZSwitch',span:24,attrs:{label:'显示所有','active-value':1,'inactive-value':0}}
        ] }]);
const columns = [{ field: 'candidateName', title: '候选人', width: 140, visible: true }, { field: 'jobTitle', title: '面试职位', width: 200, visible: true }, { field: 'roundNo', title: '轮次', width: 80, visible: true, slot: 'roundNo' }, { field: 'meetingState', title: '会议安排', width: 140, visible: true, slot: 'meetingState' },{ field: 'phase', title: '任务状态', width: 150, visible: true, slot: 'phase' }, {field:'score',title:'评分',width:120,visible:true,slot:'score'}, { field: 'startAt', title: '开始时间 / 候选范围', width: 190, visible: true, slot: 'startAt' }, { field: 'endAt', title: '结束时间', width: 190, visible: true, slot: 'endAt' }, { field: 'expiresAt', title: '处理截止', width: 190, visible: true, slot: 'expiresAt' }];
const tableConfig = computed(() => ({ columns: [...columns, { field: 'taskActions', title: '操作', slot: 'taskActions', width: 220, fixed: 'right', visible: true }], multiSelect: false, rowConfig: { drag: false } }));
const pageInfo = computed(() => ({ count: Number(tasks.value.total || 0), ...page.value }));
function stamp(raw) {
    if (!raw)
        return '—';
    const value = String(raw).replace(' ', 'T'), date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(value) ? value : value + 'Z');
    return isNaN(date.getTime()) ? String(raw) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' }).format(date);
}
function cell(row, column) {if(['startAt','endAt'].includes(column.field))return interviewTime(row[column.field]);
    if(column.field==='score')return row.score==null?'—':`${(Number(row.score)/10).toFixed(1)} / 10分`;
    if (column.field === 'roundNo')
        return round(row.roundNo);
    if (column.field === 'phase')
        return labels[row.phase] || row.phase;
    if (column.field === 'meetingState')
        return row.arrangementSubmitted===true?`已安排（${row.meetingMode==='offline'?'线下':'线上'}）`:row.arrangementSubmitted===false||row.recordKind==='proposal'?'待准备':'—';
    return /At$/.test(column.field) ? stamp(row[column.field]) : row[column.field] || '—';
}
function needsInvitationConfirmation(row) { return row.recordKind==='participant_invitation'&&['transfer_pending','addition_pending'].includes(row.phase); }
function taskButton(row) { const confirm=needsInvitationConfirmation(row);return { buttonId: 'detail', label: confirm?'去确认':row.phase === 'awaiting_interviewer' ? '提供可面试时段' : row.phase === 'awaiting_candidate' ? '查看选时进度' : '任务详情', size: 'small', type: confirm?'danger':'primary', link: true, text: true, color: confirm?'var(--el-color-danger)':'var(--el-color-primary)', bgColor: 'transparent', style: '' }; }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    busy.value = true;
    error.value = '';
    try {
        tasks.value = value(await service.button('search').query({ 'schedule.tasks': { ...condition.value, ...page.value } }), 'schedule.tasks');
    }
    catch (e) {
        error.value = e?.message || e?.msg || e?.response?.data?.msg || '本人面试任务读取失败，请刷新重试';
    }
    finally {
        busy.value = false;
    }
}
function resetConditions() { condition.value = {}; conditionKey.value++; load(true); }
provide(refreshBusinessKey, () => load());
function canEvaluate(row) { return row.recordKind === 'appointment' && row.mode === 'human' && row.phase!=='transferred' && ['confirmed', 'completed'].includes(row.state); }
function openCandidateTask(row) {
    if (busy.value) return;
    const evaluate = row.phase !== 'awaiting_candidate' && canEvaluate(row) && (row.state === 'completed' || interviewTimestamp(row.endAt) <= Date.now());
    return inspect(row.recordKind, row, evaluate);
}
async function inspect(type, row, evaluateOnly = false) {
    busy.value = true;
    try {
        kind.value = type;
        detail.value = value(await service.button('detail').query({ 'schedule.staffDetail': { kind: type, id: row.id } }), 'schedule.staffDetail');
        evaluation.value = { ...detail.value?.evaluation, ...evaluationForm(detail.value, detail.value?.evaluation) };
        evaluationOpen.value = evaluateOnly;
        detailOpen.value = !evaluateOnly;
    }
    catch (e) {
        ElMessage.error(e.message);
    }
    finally {
        busy.value = false;
    }
}
async function confirmSlots() {
    if (!detail.value)
        return;
    const selections = timeSelector.value?.validate();
    if (!selections)
        return;
    let invalidate = false;
    const agreed = detail.value.candidateSelection;
    if (agreed && !selections.some(slot => new Date(slot.startAt).getTime() === new Date(agreed.startAt).getTime() && new Date(slot.startAt).getTime() + slot.durationMinutes * 60000 === new Date(agreed.endAt).getTime())) {
        try {
            await ElMessageBox.confirm('您提供的时段不包含应聘者已选的时段。继续提交将取消应聘者原选择，并请应聘者重新选择具体面试时间。', '更新可面试时段', { confirmButtonText: '提交并请应聘者重选', cancelButtonText: '返回调整' });
            invalidate = true;
        }
        catch {
            return;
        }
    }
    busy.value = true;
    try {
        const response = await service.button('confirmSlots').exec({ 'schedule.confirmSlots': { id: detail.value.id, expectedRevision: detail.value.revision, selections, ...(invalidate ? { invalidateCandidateConfirmation: true } : {}) } });
        const result = value(response, 'schedule.confirmSlots');
        detailOpen.value = false;
        ElMessage.success(result.state === 'booked' ? '已生成正式预约' : '可面试时段已提交，供 HR 和应聘者选择具体时间');
        await load();
    }
    catch (e) {
        ElMessage.error(e.message);
    }
    finally {
        busy.value = false;
    }
}
function respond(type) { responseType.value = type; responseOpen.value = true; }
async function submitResponse(response) {
    if (!detail.value || busy.value)
        return;
    busy.value = true;
    try {
        await service.button('decline').exec({ 'schedule.decline': { id: detail.value.id, expectedRevision: detail.value.revision, ...response } });
        responseOpen.value = false;
        detailOpen.value = false;
        ElMessage.success('已反馈到面试安排，等待 HR 处理');
        await load();
    }
    catch (e) {
        ElMessage.error(e.message || '反馈提交失败');
    }
    finally {
        busy.value = false;
    }
}
async function decline() {
    if (!detail.value)
        return;
    let reason = '';
    try {
        reason = (await ElMessageBox.prompt('填写本次无法参加的原因', '拒绝排期', { inputValidator: (v) => !!v?.trim() || '请填写原因' })).value;
    }
    catch {
        return;
    }
    busy.value = true;
    try {
        await service.button('decline').exec({ 'schedule.decline': { id: detail.value.id, expectedRevision: detail.value.revision, reason } });
        detailOpen.value = false;
        await load();
    }
    catch (e) {
        ElMessage.error(e.message);
    }
    finally {
        busy.value = false;
    }
}
async function saveEvaluation(submit=false) {
    if (!detail.value || busy.value || aiGenerating.value) return;
    const issue = evaluationError(evaluation.value,submit);
    if (issue) { ElMessage.error(issue); return; }
    const button=submit?'submit':'save',target=submit?'submitEvaluation':'evaluate';
    busy.value = true;
    try {
        const response=await service.button(button).exec({ [`schedule.${target}`]: { appointmentId: detail.value.id, expectedAppointmentRevision: detail.value.revision, ...(evaluation.value.id ? { id: evaluation.value.id, expectedRevision: evaluation.value.revision } : {}), score: evaluation.value.score, recommendation: evaluation.value.recommendation, content: evaluation.value.content, evaluationDetails: evaluation.value.evaluationDetails, ccEmployeeIds: evaluation.value.ccEmployeeIds } });
        const saved=value(response,`schedule.${target}`);
        evaluation.value={...evaluation.value,id:saved.id,revision:saved.revision};
        if(submit){evaluationOpen.value=false;detailOpen.value=false;}
        ElMessage.success(submit?'评价已提交并确认面试完成':'评价已保存');
        await load();
    } catch (e) { ElMessage.error(e.message || (submit?'面试评价提交失败':'面试评价保存失败')); }
    finally { busy.value = false; }
}

function round(n) { return { 1: '初面', 2: '二面', 3: '三面' }[String(n)] || `第${n}轮面试`; }
onMounted(load);
onActivated(load);
return {service,tasks,error,busy,detailOpen,evaluationOpen,detail,kind,timeSelector,evaluation,aiGenerating,responseOpen,responseType,labels,value,width,condition,conditionKey,page,conditionFC,columns,tableConfig,pageInfo,stamp,cell,taskButton,needsInvitationConfirmation,load,resetConditions,canEvaluate,inspect,openCandidateTask,confirmSlots,respond,submitResponse,decline,saveEvaluation,round};
}
