// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { canRecommendJobs, canAutomaticallySelectJob } from "./jobRecommendationState";
import { requireAppliedJobSelection } from "./jobSelectionResult";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const service = useDataService('applicationList'), record = ref(), selected = ref([]), directJobId = ref(''), loading = ref(false), submitting = ref(false), selectionMode = ref('manual'), error = ref('');
const eligible = computed(() => props.jobs.filter(job => job.status === 'published'));
const results = computed(() => (record.value?.ai || []).filter((row) => row.kind === 'recommend'));
const active = computed(() => results.value.some((row) => ['pending', 'running', 'retry_wait', 'unknown'].includes(row.state) && String(row.sourceRevision) === String(record.value?.revision)));
const reviewable = computed(() => canRecommendJobs(record.value?.state,record.value?.screenState,record.value?.ai,record.value?.latestConclusion)&&record.value?.recommendation?.canRecommend!==false);
const automaticAllowed = computed(() => canAutomaticallySelectJob(record.value?.state)&&record.value?.recommendation?.canAutoSelect!==false);
const selectable = computed(() => reviewable.value&&record.value?.recommendation?.canSelect===true);
let generation = 0, timer;
function stop() {
    if (timer)
        clearTimeout(timer);
    timer = undefined;
}
async function refresh(token = generation) {
    if (!props.open || !props.application?.id)
        return;
    try {
        const response = await service.button('detail').query({ 'recruitment.detail': { id: props.application.id } });
        if (token !== generation || !props.open)
            return;
        const value = dataset(response, 'recruitment.detail');
        const next = value?.data ?? value;
        const changed = record.value && String(record.value.revision) !== String(next?.revision);
        record.value = next;
        error.value = '';
        if (!automaticAllowed.value) selectionMode.value = 'manual';
        if (changed)
            emit('changed', next);
        if (results.value.some((row) => ['pending', 'running', 'retry_wait'].includes(row.state)))
            timer = setTimeout(() => refresh(token), 2000);
    }
    catch (e) {
        if (token === generation)
            error.value = e instanceof Error ? e.message : '推荐记录读取失败，请刷新重试';
    }
}
async function reload() {
    stop();
    loading.value = true;
    try {
        await refresh();
    }
    finally {
        loading.value = false;
    }
}
async function submit() {
    if (!record.value || !selected.value.length || submitting.value || active.value || !reviewable.value)
        return;
    if (selected.value.length > 3) {error.value = '每次请选择1到3个职位';return;}
    submitting.value = true;
    error.value = '';
    generation++;
    stop();
    try {
        await service.button('audit').exec({ 'recruitment.recommendJobs': { id: record.value.id, expectedRevision: record.value.revision, jobIds: selected.value, selectionMode: selectionMode.value } });
        ElMessage.success('职位推荐已提交');
        emit('changed');
        await refresh();
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '职位推荐提交失败';
    }
    finally {
        submitting.value = false;
    }
}
async function saveDirectJob() {
    const job = eligible.value.find(job => String(job.value) === directJobId.value);
    if (job) await selectJob(undefined, {jobId:job.value, jobTitle:job.label});
}
async function selectJob(execution, job) {
    if (!record.value || submitting.value || execution && active.value || !selectable.value)
        return;
    const id = record.value.id, revision = record.value.revision;
    submitting.value = true;
    error.value = '';
    generation++;
    stop();
    const token = generation;
    try {
        await ElMessageBox.confirm(`将当前职位“${record.value.snapshot?.job?.title||'当前职位'}”调整为“${job.jobTitle||job.title||'所选职位'}”，重新初筛并从首轮面试开始。原初筛和面试记录会保留。确认转岗？`, '采用推荐职位', {confirmButtonText:'确认转岗并重新初筛'});
        if (token !== generation || !props.open || String(props.application?.id) !== String(id)) return;
        const response = await service.button('audit').exec({ 'recruitment.selectRecommendedJob': { id, expectedRevision: revision, ...(execution ? {executionId:execution.id} : {}), jobId: job.jobId } });
        const value = dataset(response, 'recruitment.selectRecommendedJob');
        requireAppliedJobSelection(value?.data ?? value, job.jobId);
        ElMessage.success('已替换当前岗位并提交重新初筛');
        emit('changed');
        await refresh();
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close') error.value = e instanceof Error ? e.message : '岗位选择失败，请刷新后重试';
    }
    finally {
        submitting.value = false;
    }
}
watch(() => [props.open, props.application?.id], async () => {
    generation++;
    stop();
    if (props.open) {
        record.value = undefined;
        selected.value = [];
        directJobId.value = '';
        selectionMode.value = 'manual';
        error.value = '';
        await reload();
    }
}, { immediate: true });
onBeforeUnmount(() => { generation++; stop(); });
return {props,emit,service,record,selected,directJobId,loading,submitting,selectionMode,error,eligible,results,active,reviewable,automaticAllowed,selectable,generation,timer,stop,refresh,reload,submit,selectJob,saveDirectJob};
}
