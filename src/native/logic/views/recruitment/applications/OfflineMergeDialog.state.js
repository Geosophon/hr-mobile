// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const open = mobileModel(__props, __emit, { required: true });
const props = __props, emit = __emit;
const service = useDataService('applicationList'), loading = ref(false), saving = ref(false), error = ref(''), confirmed = ref(false), primaryOfflineId = ref('');
const manifest = ref(), pages = ref([]), dragging = ref();
const resumes = computed(() => props.records.map(record => ({ ...record, jobTitle: record.title, ...manifest.value?.resumes?.find((resume) => String(resume.id) === String(record.id)) })));
function errorMessage(cause, fallback) {
    if (typeof cause === 'string' && cause.trim() && cause.toLowerCase() !== 'error')
        return cause;
    if (cause && typeof cause === 'object') {
        const message = cause.message || cause.msg;
        if (typeof message === 'string' && message.trim() && message.toLowerCase() !== 'error')
            return message;
    }
    return fallback;
}
const pendingReason = computed(() => {
    if (saving.value)
        return '正在合并，请稍候';
    if (loading.value)
        return '正在检查收录记录和图片，请稍候';
    if (!manifest.value)
        return error.value ? '图片检查未通过，请点击“重新检查”' : '图片尚未加载，请点击“重新检查”';
    if (pages.value.length < 2)
        return '至少需要两张有效图片才能合并';
    if (!primaryOfflineId.value)
        return '请选择要保留的主简历';
    if (!confirmed.value)
        return '请核对图片和页序，并勾选下方确认项';
    return '';
});
const canMerge = computed(() => !pendingReason.value);
const files = computed(() => pages.value.map(page => ({ assetId: String(page.assetId), fileName: String(page.fileName) })));
let generation = 0;
async function request(input) { const res = await service.button('offlinePrepare').query({ 'offline.prepare': input }); const value = dataset(res, 'offline.prepare'); return value?.data ?? value; }
async function load() {
    const current = ++generation;
    loading.value = true;
    error.value = '';
    manifest.value = undefined;
    pages.value = [];
    confirmed.value = false;
    primaryOfflineId.value = '';
    try {
        const value = await request({ action: 'mergePreview', ids: props.records.map(row => row.id) });
        if (current === generation && open.value) {
            manifest.value = value;
            pages.value = value.pages || [];
        }
    }
    catch (cause) {
        if (current === generation)
            error.value = errorMessage(cause, '合并图片读取失败');
    }
    finally {
        if (current === generation)
            loading.value = false;
    }
}
function stageLabel(state) { return { screening_pending: '待初筛', screening_manual: '初筛复核阶段', waiting_interview: '待面试安排', interview_confirming: '面试待确认', interview_scheduled: '已安排面试', interview_active: '面试进行中', interview_evaluation: '待面试评价', interview_passed: '面试通过', decision_pending: '待录用决定', offer_pending: '待发Offer', offer_sent: 'Offer待回复', offer_accepted: '已接受Offer', hired: '已录用', closed: '已关闭', withdrawn: '已撤回' }[state] || '招聘处理中'; }
function move(from, to) {
    if (saving.value || from === to || to < 0 || to >= pages.value.length)
        return;
    const next = [...pages.value];
    const [page] = next.splice(from, 1);
    if (page)
        next.splice(to, 0, page);
    pages.value = next;
    confirmed.value = false;
}
function drop(index) {
    if (dragging.value !== undefined)
        move(dragging.value, index);
    dragging.value = undefined;
}
async function merge() {
    if (saving.value)
        return;
    if (!canMerge.value || !manifest.value) {
        ElMessage.info(pendingReason.value || '请重新检查图片后再合并');
        return;
    }
    saving.value = true;
    error.value = '';
    try {
        const result = await request({ action: 'merge', requestKey: manifest.value.requestKey, records: manifest.value.records, assetIds: pages.value.map(page => page.assetId), confirmed: true, primaryOfflineId: primaryOfflineId.value });
        ElMessage.success('已合并为一份多页简历，后台将重新解析');
        open.value = false;
        emit('merged', String(result.id));
    }
    catch (cause) {
        error.value = errorMessage(cause, '合并未完成，请刷新后重试');
    }
    finally {
        saving.value = false;
    }
}
watch(open, value => {
    if (value)
        void load();
    else {
        generation++;
        loading.value = false;
    }
}, { immediate: true });
return {open,props,emit,service,loading,saving,error,confirmed,primaryOfflineId,manifest,pages,dragging,resumes,errorMessage,pendingReason,canMerge,files,generation,request,load,stageLabel,move,drop,merge};
}
