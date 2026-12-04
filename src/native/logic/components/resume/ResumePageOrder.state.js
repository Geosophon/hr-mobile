// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const service = useDataService('applicationList'), open = ref(false), loading = ref(false), saving = ref(false), error = ref(''), manifest = ref(), pages = ref([]), confirmed = ref(false), dragging = ref();
const files = computed(() => pages.value.map(page => ({ assetId: String(page.assetId), fileName: String(page.fileName) })));
const dirty = computed(() => JSON.stringify(pages.value.map(page => String(page.assetId))) !== JSON.stringify((manifest.value?.pages || []).map((page) => String(page.assetId))));
const canSave = computed(() => !!manifest.value && pages.value.length > 1 && dirty.value && confirmed.value && !loading.value && !saving.value);
let generation = 0;
function message(cause, fallback) { return cause instanceof Error ? cause.message : typeof cause === 'string' && cause !== 'error' ? cause : fallback; }
async function request(input) { const result = dataset(await service.button('offlinePrepare').query({ 'offline.prepare': input }), 'offline.prepare'); return result?.data ?? result; }
async function load() {
    const current = ++generation;
    loading.value = true;
    manifest.value = undefined;
    pages.value = [];
    error.value = '';
    confirmed.value = false;
    try {
        const result = await request({ action: 'pageOrderPreview', offlineId: props.order.offlineId });
        if (current !== generation || !open.value)
            return;
        manifest.value = result;
        pages.value = [...(result.pages || [])];
    }
    catch (cause) {
        if (current === generation)
            error.value = message(cause, '图片页序读取失败，请刷新后重试');
    }
    finally {
        if (current === generation)
            loading.value = false;
    }
}
function move(from, to) {
    if (saving.value || from === to || to < 0 || to >= pages.value.length)
        return;
    const next = [...pages.value], page = next.splice(from, 1)[0];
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
async function save() {
    if (saving.value)
        return;
    if (!canSave.value || !manifest.value) {
        ElMessage.info('请调整图片页序并勾选核对确认');
        return;
    }
    saving.value = true;
    error.value = '';
    try {
        await request({ action: 'reorderPages', offlineId: manifest.value.offlineId, assetId: manifest.value.assetId, expectedRevision: manifest.value.expectedRevision, expectedApplicationRevision: manifest.value.expectedApplicationRevision, assetIds: pages.value.map(page => page.assetId) });
        ElMessage.success('图片顺序已保存，原资料和处理历史保留');
        open.value = false;
        emit('saved');
    }
    catch (cause) {
        error.value = message(cause, '图片顺序保存失败，请重新打开后核对');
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
return {props,emit,service,open,loading,saving,error,manifest,pages,confirmed,dragging,files,dirty,canSave,generation,message,request,load,move,drop,save};
}
