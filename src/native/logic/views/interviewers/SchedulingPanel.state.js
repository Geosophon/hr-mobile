// Mobile-owned business state. UI is implemented separately with Vant.
import {interviewTime} from '@native/domain/interviewTime';
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import { useWindowSize } from "@vueuse/core";
import { schedulingRange, minuteDate, interviewDuration, manualSelections, canSendHistoricalRange, confirmationDeadline, initialManualStarts, nextManualStart } from "./schedulingRange";
export function useBusinessState(__props={},__emit=()=>{}) {
const { width } = useWindowSize();
const props = __props;
const emit = __emit;
const service = useDataService('appointmentList'), dialog = ref(false), busy = ref(false), error = ref(''), preview = ref(), applicationId = ref(''), interviewerId = ref(''), range = ref([new Date(), new Date()]), reason = ref(''), page = ref(1);
const selectedEmployeeName=ref('');
const interestOpen=ref(false),interestLoading=ref(false),ignoreInterests=ref(true);
let interestRequest=0;
const interestPeople=computed(()=>preview.value?.interestPeople??chosen.value?.interestPeople??[]);
const selectedProfile=computed(()=>preview.value?.profiles?.find(person=>String(person.id)===String(interviewerId.value)));
const confirmationExpiresAt = ref(null);
const durationMinutes = ref(30), timeSource = ref('matched'), manualSlots = ref([]);
let nextSlotKey = 0;
const historicalRange = computed(() => canSendHistoricalRange(range.value, durationMinutes.value));
const canOffer = computed(() => !interestLoading.value&&!interestOpen.value&&!!applicationId.value && (mode.value === 'digital' || !!preview.value && !!interviewerId.value && (timeSource.value === 'manual' ? manualSlots.value.length > 0 : !!preview.value.total || historicalRange.value)));
function addManualSlot() { try { const start=nextManualStart(manualSlots.value, range.value?.[0] ?? undefined, preview.value?.interviewerAvailability, durationMinutes.value); manualSlots.value.push({key:++nextSlotKey,start}); error.value=start?'':'暂无符合面试官设置的可用默认时段，请手动填写开始时间'; } catch(e) { error.value=e instanceof Error?e.message:'默认时段生成失败'; } }
function manualEnd(start) { return start ? interviewTime(start.getTime() + (durationMinutes.value ?? 30) * 60000) : '—'; }
watch(timeSource, source => {
    if (source !== 'manual' || manualSlots.value.length) return;
    try {
        manualSlots.value = initialManualStarts(range.value?.[0] ?? minuteDate(), durationMinutes.value, preview.value?.interviewerAvailability).map(start => ({ key: ++nextSlotKey, start }));
        if (!manualSlots.value.length) { addManualSlot(); return; }
        error.value = '';
    } catch (e) {
        error.value = e instanceof Error ? e.message : '默认时段生成失败，请调整开始时间和面试时长';
    }
});
const resumeOpen = ref(false), resume = ref();
const picker = ref(false), candidates = ref([]), total = ref(0), candidatePage = ref(1), candidatePageSize = ref(10), keyword = ref(''), stage = ref(''), chosen = ref(), mode = ref('digital'), digitalSlots = ref([{ range: null }]);
const candidateLoading = ref(false), candidateError = ref(''), candidatesLoaded = ref(false), candidateQuery = ref({keyword:'',stage:''});
let candidateRequest = 0;
const candidateFiltered = computed(() => !!(candidateQuery.value.keyword || candidateQuery.value.stage));
const candidateEmptyTitle = computed(() => candidateFiltered.value ? '未找到符合条件的候选人' : '暂无可安排的候选人');
const candidateEmptyHint = computed(() => candidateFiltered.value ? '请调整姓名、职位或候选阶段后重试。' : '仅显示当前账号有权限安排且已进入面试阶段的投递，请先在投递管理确认候选人的处理进度。');
function resetCandidateSearch() { keyword.value='';stage.value='';void loadCandidates(true); }
onBeforeUnmount(() => { candidateRequest++;interestRequest++; });
const stages = [['全部可安排简历', ''], ['待初面', 'waiting_interview:1'], ['初面通过', 'interview_passed:1'], ['待二面', 'waiting_interview:2'], ['二面通过', 'interview_passed:2'], ['待三面', 'waiting_interview:3'], ['三面通过', 'interview_passed:3'], ['待后续面试', 'waiting_interview']];
const educationLabels = { any: '未说明', high_school: '高中', college: '大专', bachelor: '本科', master: '硕士', doctor: '博士' };
function round(n) { return { 1: '初面', 2: '二面', 3: '三面' }[String(n)] || `第${n}轮面试`; }
function value(res, key) { const d = dataset(res, key); return d?.data ?? d; }
function stamp(raw) { return raw ? new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short' }).format(new Date(raw)) : '—'; }
async function loadCandidates(reset = false) {
    if (reset) candidatePage.value = 1;
    const request = ++candidateRequest;
    const query = {keyword:keyword.value.trim(),stage:stage.value};
    candidateLoading.value = true;
    candidateError.value = '';
    try {
        const [state,n] = query.stage.split(':');
        const result = value(await service.button('applications').query({'schedule.applications':{page:candidatePage.value,pageSize:candidatePageSize.value,keyword:query.keyword,...(state?{state}:{}),...(n?{roundNo:Number(n)}:{})}}),'schedule.applications');
        if (request !== candidateRequest) return;
        if (!Array.isArray(result?.rows)) throw new Error('候选人查询结果不完整，请重试');
        candidates.value = result.rows;
        total.value = Number(result.total || 0);
        candidateQuery.value = query;
        candidatesLoaded.value = true;
    } catch (e) {
        if (request !== candidateRequest) return;
        candidates.value = [];
        total.value = 0;
        candidatesLoaded.value = false;
        candidateError.value = e instanceof Error && /[\u3400-\u9fff]/.test(e.message) ? e.message : '候选人查询失败，请重试';
    } finally {
        if (request === candidateRequest) candidateLoading.value = false;
    }
}
async function open() {
    interestRequest++;interestOpen.value=false;interestLoading.value=false;ignoreInterests.value=true;
    applicationId.value = String(props.appointment?.applicationRecordId || '');
    chosen.value = props.appointment ? { candidateName: props.appointment.candidateName, title: props.appointment.title, nextRoundNo: props.appointment.roundNo } : undefined;
    interviewerId.value = '';
    preview.value = undefined;
    reason.value = '';
    confirmationExpiresAt.value = null;
    mode.value = props.appointment?.mode || 'digital';
    digitalSlots.value = [{ range: null }];
    durationMinutes.value = 30;
    timeSource.value = 'matched';
    manualSlots.value = [];
    range.value = [minuteDate(), minuteDate(Date.now() + 7 * 86400000)];
    page.value = 1;
    dialog.value = true;
    error.value = '';
    if(props.entryContext&&!props.appointment){
        mode.value='human';await nextTick();chosen.value={...props.entryContext};applicationId.value=String(props.entryContext.id);interviewerId.value=String(props.entryContext.interviewerId||'');selectedEmployeeName.value=String(props.entryContext.employeeName||'');ignoreInterests.value=props.entryContext.ignoreInterests??!props.entryContext.interviewerId;picker.value=false;
    } else if (!props.appointment) {
        selectedEmployeeName.value='';
        picker.value = false;
        candidates.value = [];total.value = 0;candidateError.value = '';candidatesLoaded.value = false;keyword.value = '';stage.value = '';
        await nextTick();
        if (!dialog.value) return;
        picker.value = true;
        void loadCandidates(true);
    }
    else {
        try {
            const d = value(await service.button('detail').query({ 'recruitment.appointmentDetail': { id: props.appointment.id } }), 'recruitment.appointmentDetail');
            chosen.value = { ...chosen.value, revision: d.applicationRevision };
        }
        catch (e) {
            error.value = e.message;
        }
    }
}
function slotBound(index, bound, value) {
    const current = digitalSlots.value[index].range;
    digitalSlots.value[index].range = [bound === 0 ? value : current?.[0], bound === 1 ? value : current?.[1]];
}
async function select(app) { selectedEmployeeName.value='';error.value = '';chosen.value = app; applicationId.value = String(app.id); interviewerId.value = ''; preview.value = undefined; picker.value = false;ignoreInterests.value=true;interestOpen.value=false;await loadInterests(); }
async function loadInterests(){
 const id=applicationId.value,request=++interestRequest;interestLoading.value=true;preview.value=undefined;error.value='';
 try{
  const entry=value(await service.button('plan').query({'schedule.entryContext':{applicationRecordId:id}}),'schedule.entryContext');
  if(request!==interestRequest||id!==applicationId.value||!dialog.value)return;
  chosen.value={...chosen.value,...entry};interestOpen.value=!!entry.interestPeople?.length;
 }catch(e){if(request===interestRequest){error.value=e.message||'面试意愿读取失败，请重试';chosen.value=undefined;applicationId.value='';}}finally{if(request===interestRequest)interestLoading.value=false;}
}
function chooseInterested(person){
 interestOpen.value=false;ignoreInterests.value=!person;preview.value=undefined;
 if(person)mode.value='human';
 interviewerId.value=person?String(person.interviewerId):'';selectedEmployeeName.value=String(person?.employeeName||'');
}
function changeCandidate() { picker.value = true; loadCandidates(true); }
watch(() => props.open, v => {
    if (v)
        open();
}, { immediate: true });
watch(dialog, v => {if(!v){picker.value=false;candidateRequest++;candidateLoading.value=false;interestRequest++;interestOpen.value=false;interestLoading.value=false;}emit('update:open',v);});
watch(mode, () => { preview.value = undefined; interviewerId.value = ''; selectedEmployeeName.value=''; },{flush:'sync'});
watch([range, durationMinutes], () => { preview.value = undefined; error.value = ''; page.value = 1; }, { deep: true, flush: 'sync' });
async function match(reset = true) {
    if(interestLoading.value||interestOpen.value)return;
    preview.value = undefined;
    if (!applicationId.value || !range.value?.[0] || !range.value?.[1]) {
        error.value = '请选择简历和时间范围';
        return;
    }
    if (reset)
        page.value = 1;
    busy.value = true;
    error.value = '';
    const selectedRange = range.value.map(date => date.getTime()),selectedPerson=interviewerId.value,selectedDuration=durationMinutes.value,selectedApplication=applicationId.value,selectedMode=mode.value,selectedIgnore=ignoreInterests.value,selectedInterestRequest=interestRequest;
    try {
        const bounds = schedulingRange(range.value);
        const duration = interviewDuration(durationMinutes.value);
        const result = value(await service.button('preview').query({ 'schedule.preview': { applicationId: applicationId.value, ignoreInterests:ignoreInterests.value, ...(props.appointment ? { parentAppointmentId: props.appointment.id } : {}), ...bounds, durationMinutes: duration, page: page.value, pageSize: 100, ...(interviewerId.value ? { interviewerId: interviewerId.value } : {}) } }), 'schedule.preview');
        if (selectedInterestRequest!==interestRequest||selectedIgnore!==ignoreInterests.value||selectedApplication!==applicationId.value||selectedMode!==mode.value||!dialog.value||!range.value || selectedRange.some((time, index) => time !== range.value[index]?.getTime())||selectedPerson!==interviewerId.value||selectedDuration!==durationMinutes.value)
            return;
        preview.value = result;
        if (!interviewerId.value)
            interviewerId.value = preview.value?.recommendedInterviewerId || '';
    }
    catch (e) {
        error.value = e.message || '时段生成失败';
    }
    finally {
        busy.value = false;
    }
}
async function offer() {
    if (!applicationId.value)
        return;
    busy.value = true;
    error.value = '';
    try {
        const expiresAt = confirmationDeadline(confirmationExpiresAt.value);
        if (mode.value === 'digital') {
            if (digitalSlots.value.some(s => !s.range?.[0] || !s.range?.[1]))
                throw new Error('请填写每个备选时段的开始和结束时间');
            await service.button('digitalOffer').exec({ 'schedule.digitalOffer': { applicationId: applicationId.value, expectedRevision: chosen.value?.revision, ...(props.appointment ? { parentAppointmentId: props.appointment.id, expectedRevision: chosen.value?.revision } : {}), slots: digitalSlots.value.map(s => ({ startAt: s.range[0].toISOString(), endAt: s.range[1].toISOString() })), reason: reason.value, ...(expiresAt ? {expiresAt} : {}) } });
        }
        else {
            if (!preview.value || !interviewerId.value)
                throw new Error('请先匹配并选择面试官');
            if (timeSource.value === 'matched' && !preview.value.total && !historicalRange.value)
                throw new Error('没有可用时段，请调整范围或自己填写时段');
            const duration = interviewDuration(durationMinutes.value);
            const manual = timeSource.value === 'manual' ? manualSelections(manualSlots.value, duration) : undefined;
            const profile = (preview.value.profiles || []).find((p) => String(p.id) === String(interviewerId.value));
            await service.button('offer').exec({ 'schedule.offer': { applicationId: applicationId.value, expectedRevision: preview.value.applicationRevision, ...(props.appointment ? { parentAppointmentId: props.appointment.id } : {}), interviewerId: interviewerId.value, interviewerRevision: profile?.revision, from: preview.value.from, to: preview.value.to, durationMinutes: duration, ...(manual ? { manualSlots: manual } : {}), reason: reason.value, ...(expiresAt ? {expiresAt} : {}) } });
        }
        ElMessage.success(mode.value === 'digital' ? '备选时段已发送，等待应聘者确认' : '排期方案已发送，等待面试官确认');
        dialog.value = false;
        emit('changed');
        window.dispatchEvent(new Event('hr:refresh-page'));
    }
    catch (e) {
        error.value = e.message || '方案未提交';
    }
    finally {
        busy.value = false;
    }
}
return {interestOpen,interestLoading,ignoreInterests,loadInterests,chooseInterested,interestPeople,selectedProfile,selectedEmployeeName,confirmationExpiresAt,candidateLoading,candidateError,candidatesLoaded,candidateFiltered,candidateEmptyTitle,candidateEmptyHint,resetCandidateSearch,width,props,emit,service,dialog,busy,error,preview,applicationId,interviewerId,range,reason,page,durationMinutes,timeSource,manualSlots,nextSlotKey,historicalRange,canOffer,addManualSlot,manualEnd,resumeOpen,resume,picker,candidates,total,candidatePage,candidatePageSize,keyword,stage,chosen,mode,digitalSlots,stages,educationLabels,round,value,stamp,loadCandidates,open,slotBound,select,changeCandidate,match,offer};
}
