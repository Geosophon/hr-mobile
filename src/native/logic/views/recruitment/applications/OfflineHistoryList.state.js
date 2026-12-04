// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { intakeActions, intakeActive, intakeState } from "./offlineIntakeState";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const service = useDataService('applicationList'), records = ref([]), loading = ref(false), error = ref(''), keyword = ref(''), state = ref(''), fileType = ref(''), page = ref(1), total = ref(0), autoRefresh = ref(true), acting = ref('');
const selected = ref([]), mergeOpen = ref(false), table = ref();
function canMerge(row) { return !acting.value && ['awaiting_review', 'ready', 'claimed'].includes(String(row.state)) && /\.(png|jpe?g)$/i.test(String(row.fileName)) && !intakeActive(row); }
function select(rows) {
    selected.value = rows;
    clearTimer();
    if (!rows.length)
        schedule();
}
function openMerge() {
    if (selected.value.length < 2) {
        ElMessage.info('请至少选择两条待合并的图片收录');
        return;
    }
    if (selected.value.length > 30) {
        ElMessage.info('每次最多合并30条收录');
        return;
    }
    mergeOpen.value = true;
    clearTimer();
}
function merged(id) { mergeOpen.value = false; table.value?.clearSelection(); selected.value = []; showLatest(); emit('changed'); emit('review', { id }); }
let timer, active = false, inFlight = false, again = false, generation = 0;
function clearTimer() {
    if (timer)
        clearTimeout(timer);
    timer = undefined;
}
function schedule() {
    clearTimer();
    if (active && autoRefresh.value && !selected.value.length && !mergeOpen.value)
        timer = setTimeout(() => load(false, true), records.value.some(intakeActive) ? 3000 : 10000);
}
async function load(reset = false, quiet = false) {
    if (!active)
        return;
    if (reset)
        page.value = 1;
    generation++;
    clearTimer();
    if (!quiet)
        loading.value = true;
    if (inFlight) {
        again = true;
        return;
    }
    inFlight = true;
    const current = generation;
    try {
        const res = await service.button('offlineList').query({ 'offline.list': { page: page.value, pageSize: 20, keyword: keyword.value, processingState: state.value, ...(fileType.value ? { fileType: fileType.value } : {}) } });
        if (!active || current !== generation)
            return;
        const result = dataset(res, 'offline.list');
        records.value = result.data || result.datas || [];
        total.value = Number(result.pageInfo?.count || 0);
        error.value = '';
        emit('count', total.value);
    }
    catch (e) {
        if (active && current === generation)
            error.value = e instanceof Error ? e.message : '线下收录列表加载失败';
    }
    finally {
        inFlight = false;
        if (active) {
            loading.value = false;
            if (again) {
                again = false;
                void load(false, true);
            }
            else
                schedule();
        }
    }
}
async function parse(row, retry = false) {
    if (acting.value)
        return;
    const action = retry ? 'retry' : 'parse';
    if (!intakeActions(row).includes(action))
        return;
    acting.value = String(row.id);
    try {
        await service.button('offlineParse').query({ 'offline.parse': { id: row.id, ...(row.parseId ? { expectedRevision: row.revision, parseId: row.parseId, parseRevision: row.parseRevision } : {}) } });
        ElMessage.success('已提交后台解析，可稍后从列表查看结果');
        await load(false, true);
        emit('changed');
    }
    catch (cause) {
        ElMessage.error(cause instanceof Error ? cause.message : '解析未启动，请刷新后重试');
        void load(false, true);
    }
    finally {
        acting.value = '';
    }
}
function view(row, resolution) { emit('review', { ...row, resolution, showProgress: intakeActive(row) || intakeState(row) === 'unknown' }); }
async function remove(row) {
    if (acting.value)
        return;
    try {
        await ElMessageBox.confirm(`确定删除“${row.fileName || '此收录记录'}”？删除后将从线下收录列表移除；已撤回记录的原投递同时归档，同时删除独占的简历文件及解析资料，保留操作历史；其他有效记录共用的文件保留。删除后可重新上传，仍有有效记录使用相同简历时会继续提示重复。尚未撤回的已确认记录不能删除。`, '删除线下收录', { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消', confirmButtonClass: 'el-button--danger' });
    }
    catch {
        return;
    }
    if (acting.value)
        return;
    acting.value = String(row.id);
    try {
        const result=await service.button('offlineDelete').query({ 'offline.delete': { id: row.id, expectedRevision: row.revision, ...(row.applicationRecordId ? { expectedApplicationRevision: row.applicationRevision } : {}) } });
        if(Number((dataset(result,'offline.delete')?.data??dataset(result,'offline.delete'))?.fileCleanupPending||0)>0)ElMessage.warning('收录记录已删除并解除查重，部分文件待清理，请联系维护人员');else ElMessage.success('收录记录及独占简历文件已删除');
        if (records.value.length === 1 && page.value > 1)
            page.value--;
        await load(false, true);
        emit('changed');
    }
    catch (cause) {
        ElMessage.error(cause instanceof Error ? cause.message : '删除失败，请刷新后重试');
        void load(false, true);
    }
    finally {
        acting.value = '';
    }
}
async function withdraw(row) {
    if (acting.value)
        return;
    try {
        await ElMessageBox.confirm('撤回后退回待核对资料，从投递记录中移除，历史归档保留，停止未完成任务并撤销未使用绑定码。可删除收录，或重新确认恢复原投递并再次初筛。是否继续？', '撤回线下收录', { type: 'warning', confirmButtonText: '撤回到待核对', cancelButtonText: '取消' });
    }
    catch {
        return;
    }
    if (acting.value)
        return;
    acting.value = String(row.id);
    try {
        await service.button('offlinePrepare').query({ 'offline.prepare': { action: 'withdraw', id: row.id, expectedRevision: row.revision, expectedApplicationRevision: row.applicationRevision, confirmed: true } });
        ElMessage.success('已撤回到待核对资料');
        table.value?.clearSelection();
        selected.value = [];
        await load(false, true);
        emit('changed');
        emit('review', { id: row.id });
    }
    catch (cause) {
        ElMessage.error(cause instanceof Error ? cause.message : typeof cause === 'string' && cause !== 'error' ? cause : '撤回失败，请刷新后核对是否已安排面试');
        void load(false, true);
    }
    finally {
        acting.value = '';
    }
}
function showLatest() { keyword.value = ''; state.value = ''; fileType.value = ''; void load(true); }
function stamp(value) {
    if (!value)
        return '—';
    const raw = String(value).replace(' ', 'T');
    const date = new Date(/[zZ]|[+-]\d\d:\d\d$/.test(raw) ? raw : raw + 'Z');
    return isNaN(date.getTime()) ? raw : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
watch(() => props.refresh, () => load(false, true));
watch(autoRefresh, schedule);
watch(mergeOpen, schedule);
onMounted(() => { active = true; void load(); });
onBeforeUnmount(() => { active = false; generation++; clearTimer(); });
void 0;
return {props,emit,service,records,loading,error,keyword,state,fileType,page,total,autoRefresh,acting,selected,mergeOpen,table,canMerge,select,openMerge,merged,timer,active,inFlight,again,generation,clearTimer,schedule,load,parse,view,remove,withdraw,showLatest,stamp};
}
