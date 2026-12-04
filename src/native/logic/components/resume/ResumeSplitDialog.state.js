// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const service = useDataService('applicationList'), open = ref(false), loading = ref(false), saving = ref(false), error = ref(''), manifest = ref(), pages = ref([]), groupCount = ref(2), confirmed = ref(false);
const groups = computed(() => Array.from({ length: groupCount.value }, (_, index) => pages.value.filter(page => page.group === index + 1).map(page => String(page.key))));
const canSave = computed(() => !!manifest.value && !loading.value && !saving.value && confirmed.value && duplicateReady.value && groups.value.length >= 2 && groups.value.every(group => group.length > 0) && groups.value.flat().length === manifest.value.pages.length);
const files = computed(() => (manifest.value?.files || []).map((file) => ({ assetId: String(file.assetId), fileName: String(file.fileName) })));
const conflicts = ref([]), duplicateSelections = ref({}), existing = ref(), viewing = ref(false), viewLoading = ref(false), viewError = ref('');
const duplicateReady = computed(() => conflicts.value.every(conflict => { const choice = duplicateSelections.value[conflict.group]; return conflict.keepOriginal ? choice === 'keep' : conflict.matches.some((match) => match.canReuse && String(match.offlineId) === choice); }));
const duplicateChoices = computed(() => conflicts.value.flatMap(conflict => {
    const selected = duplicateSelections.value[conflict.group];
    if (conflict.keepOriginal)
        return selected === 'keep' ? [{ group: conflict.group, keepOriginal: true }] : [];
    const match = conflict.matches.find((item) => String(item.offlineId) === selected);
    return match ? [{ group: conflict.group, offlineId: String(match.offlineId), assetId: String(match.assetId), expectedRevision: match.expectedRevision }] : [];
}));
const stateLabels = { awaiting_review: '待核对', ready: '已确认资料', claimed: '已认领', closed: '已关闭' };
function resetDuplicates() { conflicts.value = []; duplicateSelections.value = {}; confirmed.value = false; }
function chooseDuplicate(group, value) { duplicateSelections.value = { ...duplicateSelections.value, [group]: value }; confirmed.value = false; }
async function viewExisting(id) {
    const current = ++viewGeneration;
    viewing.value = true;
    viewLoading.value = true;
    viewError.value = '';
    existing.value = undefined;
    try {
        const value = dataset(await service.button('offlineDetail').query({ 'offline.detail': { id } }), 'offline.detail');
        if (current === viewGeneration && viewing.value)
            existing.value = value?.data ?? value;
    }
    catch (cause) {
        if (current === viewGeneration)
            viewError.value = message(cause, '已有收录读取失败，请重新查看');
    }
    finally {
        if (current === viewGeneration)
            viewLoading.value = false;
    }
}
let generation = 0, viewGeneration = 0;
function message(cause, fallback) { return cause instanceof Error ? cause.message : typeof cause === 'string' && cause !== 'error' ? cause : fallback; }
async function request(input) { const value = dataset(await service.button('offlinePrepare').query({ 'offline.prepare': input }), 'offline.prepare'); return value?.data ?? value; }
async function load() {
    resetDuplicates();
    const current = ++generation;
    loading.value = true;
    manifest.value = undefined;
    pages.value = [];
    confirmed.value = false;
    error.value = '';
    groupCount.value = 2;
    try {
        const result = await request({ action: 'splitPreview', offlineId: props.split.offlineId });
        if (current !== generation || !open.value)
            return;
        manifest.value = result;
        pages.value = result.pages.map((page) => ({ ...page, group: 1 }));
    }
    catch (cause) {
        if (current === generation)
            error.value = message(cause, '拆分清单读取失败，请刷新后重试');
    }
    finally {
        if (current === generation)
            loading.value = false;
    }
}
function assign(key, group) {
    if (saving.value || group < 1 || group > groupCount.value)
        return;
    pages.value = pages.value.map(page => String(page.key) === String(key) ? { ...page, group } : page);
    resetDuplicates();
}
function eachPage() {
    if (saving.value)
        return;
    groupCount.value = pages.value.length;
    pages.value = pages.value.map((page, index) => ({ ...page, group: index + 1 }));
    resetDuplicates();
}
function addGroup() {
    if (saving.value || groupCount.value >= pages.value.length)
        return;
    groupCount.value++;
    resetDuplicates();
}
function removeGroup(group) {
    if (saving.value || groupCount.value <= 2)
        return;
    pages.value = pages.value.map(page => ({ ...page, group: page.group === group ? 1 : page.group > group ? page.group - 1 : page.group }));
    groupCount.value--;
    resetDuplicates();
}
function move(from, to) {
    if (saving.value || to < 0 || to >= pages.value.length)
        return;
    const next = [...pages.value], page = next.splice(from, 1)[0];
    if (page)
        next.splice(to, 0, page);
    pages.value = next;
    resetDuplicates();
}
async function save() {
    if (saving.value)
        return;
    if (!canSave.value || !manifest.value) {
        ElMessage.info('请将全部页面分成至少两份非空简历，并确认页面归属');
        return;
    }
    saving.value = true;
    error.value = '';
    const source = manifest.value;
    try {
        const result = await request({ action: 'split', offlineId: source.offlineId, assetId: source.assetId, expectedRevision: source.expectedRevision, expectedApplicationRevision: source.expectedApplicationRevision, parseId: source.parseId, parseRevision: source.parseRevision, requestKey: source.requestKey, groups: groups.value, confirmed: true, ...(conflicts.value.length ? { duplicateChoices: duplicateChoices.value } : {}) });
        if (result.needsResolution) {
            conflicts.value = result.conflicts;
            duplicateSelections.value = {};
            confirmed.value = false;
            return;
        }
        ElMessage.success(result.reusedIds?.length ? `已完成${result.count}份简历分组，复用${result.reusedIds.length}条已有收录；当前收录及新增收录请重新核对` : `已拆成${result.count}份简历，请分别重新解析或核对资料`);
        open.value = false;
        emit('saved', result.ids.map(String));
    }
    catch (cause) {
        error.value = message(cause, '拆分未完成，请核对当前记录后重试');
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
        viewGeneration++;
        viewing.value = false;
    }
});
return {props,emit,service,open,loading,saving,error,manifest,pages,groupCount,confirmed,groups,canSave,files,conflicts,duplicateSelections,existing,viewing,viewLoading,viewError,duplicateReady,duplicateChoices,stateLabels,resetDuplicates,chooseDuplicate,viewExisting,generation,viewGeneration,message,request,load,assign,eachPage,addGroup,removeGroup,move,save};
}
