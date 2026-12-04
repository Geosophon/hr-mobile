// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage } from "@native/ui/feedback";
import { applySuggestion, groupingPreview, isImage, movePage, newGroup } from "./offlineImageGroups";
export function useBusinessState(__props={},__emit=()=>{}) {
const groups = mobileModel(__props, __emit, { required: true });
const props = __props;
const emit = __emit;
const service = useDataService('applicationList'), active = ref(false), error = ref(''), warnings = ref([]);
const locked = computed(() => props.disabled || active.value);
const dragging = ref();
const dropTarget = ref();
const fileArea = ref(), receivingFiles = ref(false);
const canDrag = (group) => !locked.value && !group.id;
function endDrag() { dragging.value = undefined; dropTarget.value = undefined; }
function startDrag(event, group, pageKey) {
    if (!canDrag(group) || !event.dataTransfer || event.target.closest('button,input,select,textarea,.el-select')) {
        event.preventDefault();
        return;
    }
    dragging.value = { groupKey: group.key, pageKey };
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', pageKey);
}
function dragOver(event, group, index) {
    if (!dragging.value || !canDrag(group))
        return;
    event.preventDefault();
    if (event.dataTransfer)
        event.dataTransfer.dropEffect = 'move';
    let boundary = group.pages.length;
    if (index !== undefined) {
        const rect = event.currentTarget.getBoundingClientRect();
        boundary = index + (event.clientX >= rect.left + rect.width / 2 ? 1 : 0);
    }
    dropTarget.value = { groupKey: group.key, index: boundary };
}
function drop(event, group) {
    const source = dragging.value, target = dropTarget.value;
    if (source && target?.groupKey === group.key && canDrag(group)) {
        event.preventDefault();
        groups.value = movePage(groups.value, source.groupKey, source.pageKey, group.key, target.index);
    }
    endDrag();
}
function leaveGroups(event) {
    if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget))
        dropTarget.value = undefined;
}
watch(locked, value => {
    if (value) {
        endDrag();
        receivingFiles.value = false;
    }
});
const images = computed(() => groups.value.filter(group => !group.id && group.pages.every(page => isImage(page.file))).flatMap(group => group.pages));
const targets = computed(() => groups.value.filter(group => !group.id && group.kind !== 'unassigned'));
const urls = new Set();
let timer, generation = 0;
function releaseUnused() {
    const used = new Set(groups.value.flatMap(group => group.pages.map(page => page.preview)));
    for (const url of urls)
        if (!used.has(url)) {
            URL.revokeObjectURL(url);
            urls.delete(url);
        }
}
function choose(event) {
    const input = event.target, files = Array.from(input.files || []);
    input.value = '';
    addFiles(files);
}
function addFiles(files) {
    if (locked.value || !files.length)
        return;
    if (files.some(file => !/\.(pdf|docx?|png|jpe?g)$/i.test(file.name))) {
        ElMessage.error('仅支持 PDF、Word、PNG 和 JPG 文件');
        return;
    }
    if (files.length + groups.value.reduce((sum, group) => sum + group.pages.length, 0) > 30) {
        ElMessage.error('每批最多选择30个文件');
        return;
    }
    const pages = files.map(file => {
        const preview = isImage(file) ? URL.createObjectURL(file) : undefined;
        if (preview)
            urls.add(preview);
        return { file, key: crypto.randomUUID(), preview };
    });
    const imagePages = pages.filter(page => isImage(page.file));
    const added = imagePages.length ? [newGroup(imagePages, 'images')] : [];
    for (const page of pages.filter(page => !isImage(page.file)))
        added.push(newGroup([page], 'document'));
    groups.value = [...groups.value, ...added];
    error.value = '';
    warnings.value = [];
}
function fileDrag(event) {
    if (!event.dataTransfer?.types.includes('Files'))
        return;
    event.preventDefault();
    event.stopPropagation();
    event.dataTransfer.dropEffect = locked.value ? 'none' : 'copy';
    receivingFiles.value = !locked.value;
}
function fileDrop(event) {
    if (!event.dataTransfer?.types.includes('Files'))
        return;
    event.preventDefault();
    event.stopPropagation();
    receivingFiles.value = false;
    addFiles(Array.from(event.dataTransfer.files));
}
function fileLeave(event) {
    leaveGroups(event);
    if (!(event.relatedTarget instanceof Node) || !fileArea.value?.contains(event.relatedTarget))
        receivingFiles.value = false;
}
function pasteFiles(event) {
    if (event.defaultPrevented || !fileArea.value?.getClientRects().length)
        return;
    const dialog = fileArea.value.closest('.el-dialog');
    if (event.target instanceof Element && event.target.closest('.el-dialog') !== dialog)
        return;
    const files = Array.from(event.clipboardData?.files || []);
    if (!files.length)
        return;
    event.preventDefault();
    addFiles(files);
}
onMounted(() => document.addEventListener('paste', pasteFiles));
function move(group, key, targetKey) {
    if (!canDrag(group))
        return;
    const page = group.pages.find(page => page.key === key);
    if (!page)
        return;
    if (targetKey === group.key || (targetKey === '__unassigned' && group.kind === 'unassigned'))
        return;
    if (targetKey !== '__new' && targetKey !== '__unassigned') {
        groups.value = movePage(groups.value, group.key, key, targetKey);
        return;
    }
    const existing = targetKey === '__unassigned' ? groups.value.find(item => item.kind === 'unassigned' && !item.id) : undefined;
    const target = existing || newGroup([], targetKey === '__new' ? (isImage(page.file) ? 'images' : 'document') : 'unassigned', targetKey === '__new' ? page.file.name : '待归组');
    groups.value = movePage(existing ? groups.value : [...groups.value, target], group.key, key, target.key);
}
function remove(group, key) {
    if (locked.value || group.id)
        return;
    groups.value = groups.value.map(item => item.key === group.key ? { ...item, pages: item.pages.filter(page => page.key !== key), reason: undefined } : item).filter(item => item.pages.length);
    releaseUnused();
}
async function request(input) {
    const response = await service.button('offlinePrepare').query({ 'offline.prepare': input });
    const value = dataset(response, 'offline.prepare');
    return value?.data ?? value;
}
function stop() {
    generation++;
    if (timer)
        clearTimeout(timer);
    timer = undefined;
    active.value = false;
    emit('busy', false);
}
async function poll(callId, current) {
    if (current !== generation)
        return;
    try {
        const result = await request({ action: 'groupStatus', callId });
        if (current !== generation)
            return;
        if (['queued', 'running'].includes(result.state)) {
            timer = setTimeout(() => poll(callId, current), 2000);
            return;
        }
        if (result.state !== 'succeeded')
            throw new Error(result.message || '智能分组未完成，可手工调整分组');
        const suggestion = result.suggestion;
        groups.value = applySuggestion(groups.value, suggestion);
        warnings.value = suggestion.warnings || [];
        stop();
        ElMessage.success('已生成分组建议，请核对每组图片和页序');
    }
    catch (cause) {
        if (current !== generation)
            return;
        error.value = cause instanceof Error ? cause.message : '分组状态读取失败，可手工调整或重新发起';
        stop();
    }
}
async function suggest() {
    if (locked.value)
        return;
    if (!props.jobId) {
        ElMessage.info('请先选择招聘职位');
        return;
    }
    if (images.value.length < 2) {
        ElMessage.info('请选择至少两张图片');
        return;
    }
    active.value = true;
    emit('busy', true);
    error.value = '';
    warnings.value = [];
    const current = ++generation;
    try {
        const files = [];
        for (const page of images.value)
            files.push({ key: page.key, ...await groupingPreview(page.file) });
        if (current !== generation)
            return;
        const result = await request({ action: 'suggestGroups', jobId: props.jobId, requestKey: crypto.randomUUID(), files });
        if (current !== generation)
            return;
        await poll(String(result.callId), current);
    }
    catch (cause) {
        if (current !== generation)
            return;
        error.value = cause instanceof Error ? cause.message : '智能分组未完成，可手工调整分组';
        stop();
    }
}
onBeforeUnmount(() => {
    document.removeEventListener('paste', pasteFiles);
    stop();
    for (const url of urls)
        URL.revokeObjectURL(url);
    urls.clear();
});
return {groups,props,emit,service,active,error,warnings,locked,dragging,dropTarget,fileArea,receivingFiles,canDrag,endDrag,startDrag,dragOver,drop,leaveGroups,images,targets,urls,timer,generation,releaseUnused,choose,addFiles,fileDrag,fileDrop,fileLeave,pasteFiles,move,remove,request,stop,poll,suggest};
}
