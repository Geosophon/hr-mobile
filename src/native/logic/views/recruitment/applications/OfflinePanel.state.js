// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, nextTick, onBeforeUnmount, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import axios from "axios";
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { normalizeResumeData, resumeFields } from "@native/domain/resumeData";
import { prepareUploadImage } from "@native/domain/imageUpload";
import { OFFLINE_IMAGE_OPTIONS, OFFLINE_UPLOAD_MAX_BYTES, intakeGroupSelection } from "./offlineImageGroups";
import { intakeActive } from "./offlineIntakeState";
export function useBusinessState(__props={},__emit=()=>{}) {
const open = mobileModel(__props, __emit, 'open', { default: false });
const props = __props, emit = __emit;
const service = useDataService('applicationList'), records = ref([]), busy = ref(false), error = ref(''), jobId = ref(''), source = ref(''), recommendJobs = ref(false), recommendJobIds = ref([]);
const files = ref([]), groupingBusy = ref(false);
const selected = ref(), editor = ref(false), resumeText = ref(''), confirmed = ref(false);
const reviewJobId = ref(''), reviewSource = ref(''), forcePdfImages = ref(false), autoScreen = ref(true);
const resumeData = ref(normalizeResumeData({}));
const resumeBaseline = ref(''), reparsing = ref(false);
const progressExpanded = ref([]), progressSection = ref();
const uploadResult = ref();
const failedUploads = computed(() => files.value.filter(item => item.state === '未完成'));
function showProgress() {
    progressExpanded.value = progressExpanded.value.length ? [] : ['trace'];
    if (progressExpanded.value.length)
        nextTick(() => progressSection.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
}
const name = computed(() => String(resumeFields(resumeData.value).name || '')), phone = computed(() => String(resumeFields(resumeData.value).phone || ''));
const publishedJobs = computed(() => props.jobs.filter(job => job.status === 'published'));
const reviewJobs = computed(() => {
    const record = selected.value;
    if (!record || !record.jobId || publishedJobs.value.some(job => String(job.value) === String(record.jobId)))
        return publishedJobs.value;
    return [{ value: String(record.jobId), label: record.jobTitle || '原投递岗位', disabled: true }, ...publishedJobs.value];
});
const intakeJobs = computed(() => [{value:'uncertain',label:'不确定'},...publishedJobs.value]);
watch(jobId,value=>{if(value!=='uncertain')recommendJobs.value=false});
const needsResolution = computed(() => selected.value?.state === 'awaiting_review' && selected.value?.parse?.state === 'unknown');
const canReview = computed(() => selected.value?.state === 'awaiting_review' && ['needs_review', 'needs_manual', 'blocked', 'failed'].includes(selected.value?.parse?.state) && !busy.value && !reparsing.value);
const canReparse = computed(() => selected.value?.state === 'awaiting_review' && selected.value?.assetId && (!selected.value?.parse || ['needs_review', 'needs_manual', 'blocked', 'failed'].includes(selected.value.parse.state)) && !busy.value && !reparsing.value);
const showPdfImageOption = computed(() => {
    const record = selected.value;
    return record?.state === 'awaiting_review' && !!record.assetId && [record.fileName, ...(record.pages || []).map(page => page.fileName)].some(name => /\.pdf$/i.test(String(name)));
});
const labels = { awaiting_file: '待上传', awaiting_review: '待核对', ready: '已确认资料', claimed: '已认领', closed: '已关闭', recommending: '推荐职位中', pending: '解析排队中', running: '解析中', needs_review: '解析完成，待核对', blocked: '解析待配置', failed: '解析失败', needs_manual: '需人工核对', unknown: '结果待核查' };
let timer, generation = 0;
function stop() {
    generation++;
    if (timer)
        clearTimeout(timer);
    timer = undefined;
}
async function request(button, target, input = {}) { const res = await service.button(button).query({ [`offline.${target}`]: input }); const value = dataset(res, `offline.${target}`); return value?.data ?? value; }
async function load() {
    const ids = files.value.map(item => item.id).filter(Boolean);
    if (!ids.length) {
        records.value = [];
        return;
    }
    busy.value = true;
    error.value = '';
    try {
        const res = await service.button('offlineList').query({ 'offline.list': { page: 1, pageSize: 30, ids } });
        const result = dataset(res, 'offline.list');
        records.value = result.data || result.datas || [];
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '本次收录加载失败';
    }
    finally {
        busy.value = false;
    }
}
const currentRows = computed(() => files.value.map(item => ({ key: item.key, id: item.id, ...(records.value.find(row => String(row.id) === item.id) || {}), intakeName: `${item.label}${(item.kind === 'images' || item.pages.length > 1) ? '（' + item.pages.length + '页）' : ''}`, localState: item.state, message: item.message })));
async function importFiles() {
    if (busy.value || groupingBusy.value)
        return;
    if (!files.value.length) {
        ElMessage.info('请先选择待收录的简历文件');
        return;
    }
    if (files.value.some(item => item.kind === 'unassigned')) {
        ElMessage.info('请先为所有待归组文件选择所属简历');
        return;
    }
    if (!source.value.trim() || files.value.some(item => item.state !== '已收录' && !intakeGroupSelection(item, jobId.value, recommendJobs.value, recommendJobIds.value).jobId)) {
        ElMessage.info('请选择招聘职位并填写简历来源');
        return;
    }
    if(files.value.some(item=>item.state!=='已收录'&&intakeGroupSelection(item,jobId.value,recommendJobs.value,recommendJobIds.value).recommendJobs&&![1,2,3].includes(intakeGroupSelection(item,jobId.value,recommendJobs.value,recommendJobIds.value).recommendJobIds.length))){ElMessage.info('推荐合适职位时，请选择1至3个职位');return}
    if (files.value.length > 30) {
        ElMessage.error('每批最多30份简历');
        return;
    }
    busy.value = true;
    error.value = '';
    const selectedJob = jobId.value, selectedSource = source.value.trim(), selectedRecommend = jobId.value==='uncertain'&&recommendJobs.value;
    for (const item of files.value) {
        if (item.state === '已收录')
            continue;
        item.state = '上传中';
        item.message = '';
        item.failedFileName = undefined;
        try {
            const selection = intakeGroupSelection(item, selectedJob, selectedRecommend, recommendJobIds.value);
            for (const page of item.pages) {
                item.failedFileName = page.file.name;
                if (!page.uploadPrepared) {
                    const normalized = await prepareUploadImage(page.file, OFFLINE_UPLOAD_MAX_BYTES, OFFLINE_IMAGE_OPTIONS);
                    if (normalized !== page.file)
                        page.sha256 = undefined;
                    page.file = normalized;
                    page.uploadPrepared = true;
                }
                if (page.file.size > OFFLINE_UPLOAD_MAX_BYTES)
                    throw new Error('文件超过20MB');
                if (!page.sha256) {
                    const digest = await crypto.subtle.digest('SHA-256', await page.file.arrayBuffer());
                    page.sha256 = Array.from(new Uint8Array(digest)).map(value => value.toString(16).padStart(2, '0')).join('');
                }
            }
            item.failedFileName = undefined;
            if ((item.kind === 'images' || item.pages.length > 1) && item.pages.reduce((sum, page) => sum + page.file.size, 0) > OFFLINE_UPLOAD_MAX_BYTES)
                throw new Error(item.kind==='images'?'同一份简历的图片合计不能超过20MB':'同一份简历的文件合计不能超过20MB');
            const first = item.pages[0], prepared = await request('offlinePrepare', 'prepare', { jobId: selection.jobId, recommendJobs: selection.recommendJobs, recommendJobIds: selection.recommendJobIds, source: item.source || selectedSource, importKey: item.key, intakeName: item.label.trim() || item.pages[0].file.name, ...((item.kind === 'images' || item.pages.length > 1) ? { files: item.pages.map(page => ({ key: page.key, fileName: page.file.name, size: page.file.size, sha256: page.sha256 })) } : { fileName: first.file.name, size: first.file.size, sha256: first.sha256 }) });
            if (prepared.duplicateContent)
                throw new Error('该简历已收录，已跳过重复简历');
            item.id = String(prepared.id);
            item.recommendJobs = selection.recommendJobs;
            item.recommendJobIds = selection.recommendJobIds;
            item.jobId = selection.jobId;
            item.source = item.source || selectedSource;
            const uploads = (item.kind === 'images' || item.pages.length > 1) ? prepared.pages : [{ key: first.key, permit: prepared.permit }];
            for (const upload of uploads) {
                if (!upload.permit)
                    continue;
                const page = item.pages.find(page => page.key === upload.key);
                if (!page)
                    throw new Error('上传清单与分组不一致，请重新打开收录');
                item.failedFileName = page.file.name;
                const form = new FormData();
                form.append('file', page.file);
                const response = await axios.post(import.meta.env.VITE_APP_BUSI_HOST + upload.permit.path, form, { headers: { 'X-HR-Asset-Ticket': upload.permit.ticket } });
                if (![0, 200].includes(response.data.code))
                    throw new Error(response.data.msg || '文件上传失败');
            }
            item.state = '已收录';
            item.failedFileName = undefined;
            item.message = '文件及分组已保存，解析在后台继续，可从列表查看状态';
            emit('recorded');
        }
        catch (e) {
            const message = axios.isAxiosError(e) ? String(e.response?.data?.msg || e.message) : e instanceof Error ? e.message : typeof e === 'string' ? e : '收录未完成，可重试';
            const duplicate = message.includes('该简历已收录，已跳过重复简历');
            item.state = duplicate ? '重复已跳过' : '未完成';
            item.message = message;
            if (duplicate) {
                item.id = undefined;
                item.key = crypto.randomUUID();
            }
        }
    }
    busy.value = false;
    if (files.value.every(item => item.state === '已收录')) {
        ElMessage.success(`已收录${files.value.length}份简历，可在列表查看处理状态`);
        emit('submitted');
        open.value = false;
    }
    else {
        const duplicates = files.value.filter(item => item.state === '重复已跳过').length;
        if (duplicates)
            ElMessage.info(`已收录${files.value.filter(item => item.state === '已收录').length}份，跳过${duplicates}份重复简历`);
        if (failedUploads.value.length) {
            ElMessage.warning(`${failedUploads.value.length}份简历上传失败，请查看失败文件及原因`);
            await nextTick();
            uploadResult.value?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
        await load();
        emit('changed');
    }
}
async function poll(id, current) {
    if (current !== generation || !editor.value)
        return;
    try {
        const result = await request('offlineDetail', 'detail', { id });
        if (current !== generation || !editor.value)
            return;
        selected.value = result;
        if (result.parse?.state === 'needs_review')
            adopt(result);
        if (intakeActive(result))
            timer = setTimeout(() => poll(id, current), 2000);
        else
            emit('changed');
    }
    catch (e) {
        if (current !== generation)
            return;
        ElMessage.error(e instanceof Error ? e.message : '解析状态读取失败，请重新打开详情');
    }
}
function adopt(record) {
    const data = record.resumeData || record.parse?.result?.resumeData || record.parse?.result;
    resumeData.value = normalizeResumeData(data);
    const base = resumeData.value.baseInfo;
    if (record.name && record.name !== '待核对线下简历')
        base.name = record.name;
    if (record.phone)
        base.phone = record.phone;
    resumeText.value = record.parse?.result?.resumeText || (record.parse?.result?.textBlocks || []).map((b) => b.text).join('\n');
    resumeBaseline.value = JSON.stringify(resumeData.value);
}
async function detail(row) {
    stop();
    progressExpanded.value = row.showProgress ? ['trace'] : [];
    try {
        selected.value = await request('offlineDetail', 'detail', { id: row.id });
        reviewJobId.value = selected.value.jobId ? String(selected.value.jobId) : '';
        reviewSource.value = String(selected.value.source || '');
        confirmed.value = false;
        forcePdfImages.value = false;
        autoScreen.value = true;
        editor.value = true;
        adopt(selected.value);
        if (selected.value && intakeActive(selected.value))
            timer = setTimeout(() => poll(String(row.id), generation), 2000);
        if (row.resolution === 'retry' || row.resolution === 'manual')
            await resolveUnknown(row.resolution);
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '详情读取失败');
    }
}
async function resolveUnknown(resolution) {
    if (!selected.value || !needsResolution.value || busy.value || reparsing.value)
        return;
    const record = selected.value, current = generation;
    reparsing.value = true;
    try {
        await ElMessageBox.confirm(resolution === 'retry' ? '本次解析未得到完整结果，原简历及历史记录会保留。重新解析会发起一次新的模型调用，可能产生额外用量。确认继续？' : '转人工后，您可打开原简历逐项填写、核对资料；系统不会再等待本次解析的晚到结果。确认转人工核对？', resolution === 'retry' ? '重新解析' : '转人工核对', { confirmButtonText: resolution === 'retry' ? '确认重新解析' : '确认转人工', cancelButtonText: '取消', type: 'warning' });
        if (current !== generation || !editor.value || selected.value?.id !== record.id)
            return;
        const result = await request('offlineParse', 'parse', { id: record.id, expectedRevision: record.revision, parseId: record.parse.id, parseRevision: record.parse.revision, resolution, confirmed: true, ...(resolution === 'retry' && showPdfImageOption.value && forcePdfImages.value ? { forcePdfImages: true } : {}) });
        emit('changed');
        if (current !== generation || !editor.value)
            return;
        selected.value = result;
        confirmed.value = false;
        adopt(result);
        ElMessage.success(resolution === 'manual' ? '已转人工核对，请查看原简历并补充资料' : intakeActive(result) ? '已提交重新解析' : '已处理，请按当前状态继续核对资料');
        if (intakeActive(result))
            timer = setTimeout(() => poll(String(record.id), current), 2000);
    }
    catch (cause) {
        if (cause !== 'cancel' && cause !== 'close')
            ElMessage.error(cause instanceof Error ? cause.message : '异常处理失败，请刷新后重试');
    }
    finally {
        reparsing.value = false;
    }
}
async function reparse() {
    if (!selected.value || !canReparse.value)
        return;
    const record = selected.value;
    if (JSON.stringify(resumeData.value) !== resumeBaseline.value) {
        try {
            await ElMessageBox.confirm('重新解析完成后会替换当前未保存的核对修改，是否继续？', '重新解析', { confirmButtonText: '重新解析', cancelButtonText: '保留修改' });
        }
        catch {
            return;
        }
    }
    if (selected.value?.id !== record.id || !canReparse.value)
        return;
    stop();
    const current = generation;
    reparsing.value = true;
    confirmed.value = false;
    try {
        const result = await request('offlineParse', 'parse', { id: record.id, ...(record.parse ? { expectedRevision: record.revision, parseId: record.parse.id, parseRevision: record.parse.revision } : {}), ...(showPdfImageOption.value && forcePdfImages.value ? { forcePdfImages: true } : {}) });
        emit('changed');
        if (current !== generation || !editor.value)
            return;
        selected.value = result;
        if (result.parse?.state === 'needs_review')
            adopt(result);
        if (['pending', 'running'].includes(result.parse?.state)) {
            ElMessage.success('已开始重新解析');
            timer = setTimeout(() => poll(String(record.id), current), 2000);
        }
        else
            ElMessage.info(result.parse?.message || '解析未完成，请检查解析配置');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '重新解析未启动，请刷新详情后重试');
    }
    finally {
        reparsing.value = false;
    }
}
async function pagesChanged() {
    if (!selected.value)
        return;
    const id = selected.value.id, current = generation;
    emit('changed');
    try {
        const result = await request('offlineDetail', 'detail', { id });
        if (current !== generation || !editor.value || selected.value?.id !== id)
            return;
        selected.value = result;
        confirmed.value = false;
    }
    catch (cause) {
        if (current === generation && editor.value)
            ElMessage.error(cause instanceof Error ? cause.message : '图片顺序已保存，详情刷新失败，请重新打开核对');
    }
}
async function splitChanged() {
    if (!selected.value)
        return;
    const id = selected.value.id;
    emit('changed');
    await detail({ id });
}
async function withdraw() {
    if (!selected.value || busy.value)
        return;
    const record = selected.value;
    try {
        await ElMessageBox.confirm('撤回到待核对资料，从投递记录中移除，历史归档保留，停止未完成任务并撤销未使用绑定码。可删除收录，或重新确认恢复原投递并再次初筛。是否继续？', '撤回线下收录', { type: 'warning', confirmButtonText: '撤回到待核对', cancelButtonText: '取消' });
    }
    catch {
        return;
    }
    busy.value = true;
    try {
        await request('offlinePrepare', 'prepare', { action: 'withdraw', id: record.id, expectedRevision: record.revision, expectedApplicationRevision: record.applicationRevision, confirmed: true });
        ElMessage.success('已撤回到待核对资料');
        emit('changed');
        await detail({ id: record.id });
    }
    catch (cause) {
        ElMessage.error(cause instanceof Error ? cause.message : '撤回失败，请刷新后核对是否已安排面试');
    }
    finally {
        busy.value = false;
    }
}
async function confirm() {
    if (!selected.value || busy.value)
        return;
    if (!canReview.value) {
        ElMessage.info('请等待解析结束后核对资料');
        return;
    }
    if (!reviewJobId.value || !reviewSource.value.trim()) {
        ElMessage.info('请选择应聘岗位并填写简历来源');
        return;
    }
    const record = selected.value, shouldScreen = autoScreen.value;
    busy.value = true;
    try {
        const result = await request('offlineConfirm', 'confirm', { id: record.id, expectedRevision: record.revision, jobId: reviewJobId.value, source: reviewSource.value.trim(), name: name.value, phone: phone.value, resumeText: resumeText.value, resumeData: resumeData.value, parseRevision: record.parse?.revision, confirmed: confirmed.value, ...(record.reviewApplication || record.mergePrimaryApplication ? { expectedApplicationRevision: (record.reviewApplication || record.mergePrimaryApplication).revision } : {}) });
        editor.value = false;
        stop();
        if (shouldScreen) {
            try {
                const response = await service.button('detail').query({ 'recruitment.detail': { id: result.id } });
                const value = dataset(response, 'recruitment.detail'), application = value?.data ?? value;
                if (['screening_pending', 'screening_manual'].includes(application.state)) {
                    await service.button('screen').exec({ 'recruitment.runScreen': { id: result.id, expectedRevision: application.revision } });
                    ElMessage.success('收录已确认，初筛任务已提交');
                }
                else
                    ElMessage.info('收录已确认，投递已进入后续流程，无需再次初筛');
            }
            catch (cause) {
                ElMessage.warning(`收录已确认，自动初筛未能提交，请到投递记录查看并手动发起初筛：${cause instanceof Error ? cause.message : '初筛提交失败'}`);
            }
        }
        else
            ElMessage.success(record.withdrawnForReview ? '资料已重新确认，原投递已进入待初筛队列' : record.mergePrimaryApplication ? '主投递的完整简历已更新，原流程和历史保留' : '收录已进入待初筛队列');
        emit('changed');
        await load();
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '资料确认失败');
    }
    finally {
        busy.value = false;
    }
}
void 0;
watch(open, value => {
    if (value) {
        recommendJobs.value = false;
        recommendJobIds.value = [];
        files.value = [];
        records.value = [];
        error.value = '';
    }
    else {
        stop();
        editor.value = false;
        files.value = [];
        records.value = [];
    }
});
watch(editor, value => {
    if (!value)
        stop();
});
onBeforeUnmount(stop);
return {open,props,emit,service,records,busy,error,jobId,source,recommendJobs,recommendJobIds,intakeJobs,files,groupingBusy,selected,editor,resumeText,confirmed,reviewJobId,reviewSource,forcePdfImages,autoScreen,resumeData,resumeBaseline,reparsing,progressExpanded,progressSection,uploadResult,failedUploads,showProgress,name,phone,publishedJobs,reviewJobs,needsResolution,canReview,canReparse,showPdfImageOption,labels,timer,generation,stop,request,load,currentRows,importFiles,poll,adopt,detail,resolveUnknown,reparse,pagesChanged,splitChanged,withdraw,confirm};
}
