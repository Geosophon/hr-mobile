// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onActivated, onDeactivated, onMounted, provide, ref, watch } from "vue";
import { useRoute } from "vue-router";
import { useWindowSize } from "@vueuse/core";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import axios from "axios";
import { refreshBusinessKey } from "@native/logic/presentation";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('offerList'), route = useRoute(), { width } = useWindowSize();
const tab = ref('offers'), canOffers = ref(true), canTemplates = ref(false), busy = ref(false), error = ref('');
const data = ref({}), condition = ref({}), page = ref({ page: 1, pageSize: 20 }), conditionFC = ref(FormConfig.fromRows([])), editorFC = ref(FormConfig.fromRows([])), options = ref({});
const detailOpen = ref(false), detail = ref(), editing = ref(false), form = ref({}), internalNote = ref(''), previewText = ref(''), previewOpen = ref(false);
const picker = ref(false), keyword = ref(''), candidates = ref([]), candidateTotal = ref(0), candidatePage = ref(1);
const templateOpen = ref(false), template = ref({}), templateVersions = ref([]), templateHistory = ref(false), templatePreview = ref(false);
const bodyEditor = ref(), templateEditor = ref(), previewHtml = ref(''), templateHtml = ref('');
const responseOpen = ref(false), response = ref({}), proofs = ref([]), draftFiles = ref([]);
const labels = { draft: '草稿', sent: '待回复', accepted: '已接受', declined: '已拒绝', expired: '已过期', revoked: '已撤销', enabled: '启用', disabled: '停用', candidate: '候选人线上回复', hr: 'HR代登记', pending: '待发送', running: '发送中', blocked: '待配置/处理', failed: '发送失败', unknown: '结果待核查', succeeded: '站内可见', accepted_after_cancel: '取消后渠道受理', cancelled: '已取消', in_app: '站内', wechat: '公众号', wecom: '企业微信', offer_approval_pending: 'Offer待审批', offer_approval_returned: '审批退回', offer_approval_rejected: '审批驳回', offer_approval_approved: '审批全部通过', offer_sent: 'Offer待回复', offer_accepted: '已接受Offer（待入职）' };
const operations = { save_draft: '保存草稿', approve: '审批通过', submitApproval: '提交审批', returnApproval: '退回上一级', rejectApproval: '驳回发起人', send: '发出Offer', response: '登记回复', expire: '到期', revoke: '撤销', reopen: '准备重发', cancelAcceptance: '取消录用', exitToInterview: '返回面试流程', application_ended: '投递结束联动撤销' };
const approvalLabels = { unsubmitted: '未提交审批', pending: '审批中', returned: '退回发起人', rejected: '驳回发起人', approved: '审批通过', invalidated: '审批已失效', cancelled: '审批已取消' };
const roleLabels = { hr_recruiter: 'HR招聘', hr_approver: '录用审批人', hr_manager: 'HR负责人', hr_general_manager: '总经理' };
function allowed(action) { return detail.value?.allowedActions?.includes(action) === true; }
function approvalEvent(event) {
    const meta = event.metadata || {};
    if (meta.targetEmployeeName)
        return meta.targetEmployeeName;
    const rounds = detail.value?.approvalRounds || [];
    if (meta.toNode == null)
        return rounds.find((r) => String(r.id) === String(meta.roundId))?.initiatorName || '本轮发起人';
    const events = detail.value?.approvalEvents || [], index = events.findIndex(e => String(e.id) === String(event.id));
    const prior = events.slice(0, index).reverse().find(e => e.operation === 'approve' && String(e.metadata?.roundId) === String(meta.roundId) && String(e.metadata?.fromNode) === String(meta.toNode));
    return prior?.founderName || roleLabels[meta.roleChain?.[meta.toNode]] || '待核查原处理人';
}
const key = computed(() => tab.value === 'offers' ? 'offer.list' : 'offer.templates');
const config = computed(() => ({ columns: [...(data.value.columns || []), { field: tab.value === 'templates' ? 'templateActions' : 'offerActions', title: '操作', slot: tab.value === 'templates' ? 'templateActions' : 'offerActions', width: tab.value === 'templates' ? 200 : 140, fixed: 'right', visible: true }], multiSelect: false, opsWidth: 100, rowConfig: { drag: false } }));
function stamp(value) {
    if (!value)
        return '—';
    const date = new Date(String(value));
    return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' }).format(date);
}
function state(row) { return row.state === 'sent' && row.expiresAt && new Date(String(row.expiresAt)).getTime() <= Date.now() ? 'expired' : String(row.state); }
function cell(row, field) {
    const v = row[field];
    if (field === 'approvalStatus')
        return approvalLabels[String(v)] || '未提交审批';
    if (field === 'approvalRole')
        return roleLabels[String(v)] || '—';
    if (field === 'state')
        return labels[state(row)];
    if (field === 'status' || field === 'responseSource')
        return labels[String(v)] || '—';
    if (field === 'isReferral')
        return v == null ? '未填写' : v ? '是' : '否';
    if (field === 'isDefault')
        return v ? '是' : '否';
    return /At$|Time$/.test(field) ? stamp(v) : v ?? '—';
}
function extract(res, target) { const value = dataset(res, target); return value?.data ?? value; }
async function request(button, target, input = {}, write = false) { const params = { [`offer.${target}`]: input }; const res = write ? await service.button(button).exec(params) : await service.button(button).query(params); return extract(res, `offer.${target}`); }
async function load(reset = false) {
    if (reset)
        page.value.page = 1;
    busy.value = true;
    error.value = '';
    try {
        const input = { ...condition.value, ...page.value, requireConfig: Constant.RequireAllConfig };
        const res = await service.button(tab.value === 'offers' ? 'search' : 'templates').query({ [key.value]: input, ...(tab.value === 'offers' ? { 'offer.options': {} } : {}) });
        data.value = resolveDataset(res, key.value);
        conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
        if (tab.value === 'offers') {
            options.value = extract(res, 'offer.options');
            canTemplates.value = options.value.canTemplates === true;
            conditionFC.value.modify({ id: 'jobId', options: (options.value.jobs || []).map((x) => ({ label: x.title, value: x.id })) });
            conditionFC.value.modify({ id: 'ownerId', options: (options.value.owners || []).map((x) => ({ label: x.name, value: x.id })) });
            editorFC.value = FormConfig.fromRows(data.value.formConfig || []);
        }
    }
    catch (e) {
        error.value = e instanceof Error ? e.message : '列表读取失败';
        throw e;
    }
    finally {
        busy.value = false;
    }
}
async function safeLoad(reset = false) {
    try {
        await load(reset);
    }
    catch { /* The page displays the request error. */ }
}
async function switchTab() { condition.value = {}; page.value.page = 1; await safeLoad(); }
let detailRequest = 0;
async function show(row) {
    const current = ++detailRequest;
    busy.value = true;
    detailOpen.value = false;
    detail.value = undefined;
    try {
        const result = await request('detail', 'detail', { id: row.id });
        if (current === detailRequest) {
            detail.value = result;
            detailOpen.value = true;
        }
    }
    catch (e) {
        if (current === detailRequest)
            ElMessage.error(e instanceof Error ? e.message : '读取失败');
    }
    finally {
        if (current === detailRequest)
            busy.value = false;
    }
}
async function openLinkedOffer() {
    if (route.path !== '/recruitment/offers' || !canOffers.value || route.query.offerId == null)
        return;
    const id = route.query.offerId;
    if (typeof id !== 'string' || !/^[1-9]\d{0,18}$/.test(id) || BigInt(id) > 9223372036854775807n) {
        ++detailRequest;
        detailOpen.value = false;
        detail.value = undefined;
        busy.value = false;
        ElMessage.error('Offer链接无效');
        return;
    }
    if (detailOpen.value && String(detail.value?.id) === id)
        return;
    await show({ id });
}
function baseInput() { return { id: detail.value?.id, expectedRevision: detail.value?.revision, expectedApplicationRevision: detail.value?.applicationRevision }; }
function chooseTemplate(id) {
    const t = (options.value.templates || []).find((x) => x.versionId === id);
    if (t) {
        form.value.templateVersionId = t.versionId;
        form.value.body = t.content;
        form.value.documentJson = t.documentJson ? JSON.parse(JSON.stringify(t.documentJson)) : null;
    }
}
function edit() {
    if (!detail.value)
        return;
    form.value = { currency: 'CNY', salaryPeriod: 'monthly', ...(detail.value.draftData || {}) };
    internalNote.value = detail.value.internalNote || '';
    draftFiles.value = detail.value.draftAttachments || [];
    if (!form.value.body) {
        const t = (options.value.templates || []).find((x) => x.isDefault);
        if (t)
            chooseTemplate(t.versionId);
    }
    editing.value = true;
}
async function save() {
    if (busy.value || bodyEditor.value?.flush() === false)
        return;
    busy.value = true;
    try {
        await request('save', 'save', { ...baseInput(), data: form.value, internalNote: internalNote.value }, true);
        editing.value = false;
        await show({ id: detail.value?.id });
        await safeLoad();
        ElMessage.success('草稿已保存，修改后需重新提交审批');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '保存失败');
    }
    finally {
        busy.value = false;
    }
}
async function preview() {
    if (editing.value && bodyEditor.value?.flush() === false)
        return;
    try {
        const r = await request('preview', 'preview', { id: detail.value?.id, data: editing.value ? form.value : detail.value?.draftData });
        previewText.value = r.body;
        previewHtml.value = r.documentHtml || '';
        previewOpen.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '预览失败');
    }
}
async function searchCandidates(reset = false) {
    if (reset)
        candidatePage.value = 1;
    try {
        const r = await request('increase', 'applications', { keyword: keyword.value, page: candidatePage.value, pageSize: 10 });
        candidates.value = r.rows;
        candidateTotal.value = Number(r.total);
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '读取失败');
    }
}
async function add() { picker.value = true; keyword.value = ''; await searchCandidates(true); }
async function select(row) {
    busy.value = true;
    try {
        const r = await request('save', 'save', { applicationRecordId: row.id, expectedApplicationRevision: row.revision, data: {} }, true);
        picker.value = false;
        await show(r);
        edit();
        await safeLoad();
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '创建失败');
    }
    finally {
        busy.value = false;
    }
}
async function action(button) {
    if (!detail.value || busy.value)
        return;
    const input = baseInput();
    busy.value = true;
    try {
        if (button === 'send') {
            await ElMessageBox.confirm('发出后条款冻结，候选人可查看并回复。通知发送状态单独记录。', '发出Offer', { confirmButtonText: '发出', cancelButtonText: '取消' });
        }
        else if (button === 'submitApproval') {
            await ElMessageBox.confirm('提交后按固定角色逐级审批，审批中不能修改条款、正文或附件。', '提交审批', { confirmButtonText: '提交', cancelButtonText: '取消' });
        }
        else {
            const approval = ['approve', 'returnApproval', 'rejectApproval'].includes(button);
            const optional = button === 'approve';
            const r = await ElMessageBox.prompt(approval ? (optional ? '确认通过当前审批节点，意见选填。' : button === 'returnApproval' ? '退回到本次实际流程的上一级，请填写意见。' : '驳回到本轮发起人，请填写意见。') : '填写处理原因，历史文书和回复会保留。', operations[button] || button, { inputType: 'textarea', inputValidator: (s) => (!optional && !s?.trim()) ? '请填写意见' : s?.length > 2000 ? '意见最多2000字' : true });
            input.reason = r.value || '';
            if (button === 'cancelAcceptance') {
                try {
                    await ElMessageBox.confirm('取消由候选人提出，还是由公司提出？', '取消主体', { confirmButtonText: '候选人', cancelButtonText: '公司', distinguishCancelAndClose: true });
                    input.party = 'candidate';
                }
                catch (choice) {
                    if (choice === 'cancel')
                        input.party = 'company';
                    else
                        return;
                }
            }
        }
        await request(button, button, input, true);
        await show({ id: detail.value.id });
        await safeLoad();
        ElMessage.success('处理已保存');
        if (button === 'reopen')
            edit();
    }
    catch (e) {
        if (e instanceof Error) {
            ElMessage.error(e.message);
            await show({ id: detail.value?.id });
        }
    }
    finally {
        busy.value = false;
    }
}
function record() { response.value = { decision: 'accepted', method: 'phone', respondedAt: new Date().toISOString(), reason: '' }; proofs.value = []; responseOpen.value = true; }
async function saveResponse() {
    if (busy.value)
        return;
    busy.value = true;
    try {
        await request('recordResponse', 'recordResponse', { ...baseInput(), versionId: detail.value?.currentVersionId, ...response.value, proofAssetIds: proofs.value.map(x => x.id) }, true);
        responseOpen.value = false;
        await show({ id: detail.value?.id });
        await safeLoad();
        ElMessage.success('已登记线下回复');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '登记失败');
    }
    finally {
        busy.value = false;
    }
}
async function upload(event, proof = false) {
    const input = event.target, file = input.files?.[0];
    if (!file || busy.value)
        return;
    busy.value = true;
    try {
        const permit = await request('prepareAttachment', 'prepareAttachment', { id: detail.value?.id, fileName: file.name, size: file.size, proof });
        const body = new FormData();
        body.append('file', file);
        const result = await axios.post(String(import.meta.env.VITE_APP_BUSI_HOST || '').replace(/\/$/, '') + permit.path, body, { headers: { 'X-HR-Asset-Ticket': permit.ticket } });
        if (![0, 200].includes(result.data.code))
            throw new Error(result.data.msg || '上传失败');
        const asset = result.data.data;
        if (proof)
            proofs.value.push(asset);
        else {
            draftFiles.value.push(asset);
            form.value.attachmentIds = draftFiles.value.map(x => x.id);
        }
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '上传失败');
    }
    finally {
        input.value = '';
        busy.value = false;
    }
}
async function download(asset, version) {
    try {
        const permit = await request('download', 'download', { id: detail.value?.id, assetId: asset.id, ...(version ? { versionId: version.id } : {}) });
        const r = await axios.get(String(import.meta.env.VITE_APP_BUSI_HOST || '').replace(/\/$/, '') + permit.path, { headers: { 'X-HR-Asset-Ticket': permit.ticket }, responseType: 'blob' });
        if (r.data.type.includes('json'))
            throw new Error(JSON.parse(await r.data.text()).msg);
        const url = URL.createObjectURL(r.data);
        const a = document.createElement('a');
        a.href = url;
        a.download = permit.fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '下载失败');
    }
}
async function editTemplate(row) {
    templatePreview.value = false;
    templateHistory.value = false;
    try {
        if (row) {
            const t = await request('templateDetail', 'templateDetail', { id: row.id });
            template.value = { id: t.id, revision: t.revision, name: t.name, content: t.versions?.[0]?.content || '', documentJson: t.versions?.[0]?.documentJson || null };
            templateVersions.value = t.versions || [];
        }
        else {
            template.value = { name: '', content: '' };
            templateVersions.value = [];
        }
        templateOpen.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '模板读取失败');
    }
}
async function saveTemplate() {
    if (busy.value || templateEditor.value?.flush() === false)
        return;
    busy.value = true;
    try {
        const t = template.value;
        await request('saveTemplate', 'saveTemplate', { ...(t.id ? { id: t.id, expectedRevision: t.revision } : {}), name: t.name, content: t.content, documentJson: t.documentJson }, true);
        templateOpen.value = false;
        await safeLoad();
        ElMessage.success('模板版本已保存');
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '模板保存失败');
    }
    finally {
        busy.value = false;
    }
}
async function templateStatus(row, makeDefault = false) {
    try {
        await request('setTemplateStatus', 'setTemplateStatus', { id: row.id, expectedRevision: row.revision, status: makeDefault ? 'enabled' : row.status === 'enabled' ? 'disabled' : 'enabled', isDefault: makeDefault ? true : false }, true);
        await safeLoad();
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '状态更新失败');
    }
}
const vars = { candidateName: '姓名', company: '录用主体', department: '部门', position: '岗位', location: '地点', salary: '薪资', currency: '币种', salaryPeriod: '薪资周期', salaryNote: '薪资说明', startDate: '入职日期', expiresAt: '回复截止', contactName: '联系人', contactPhone: '联系电话' };
const templatePreviewText = computed(() => String(template.value.content || '').replace(/\{\{\s*([A-Za-z][A-Za-z0-9]*)\s*}}/g, (_, k) => '〔' + (vars[k] || k) + '〕'));
function insertVariable(key) { templateEditor.value?.insertVariable(key); }
async function rowAction(button, row) {
    if (tab.value === 'offers')
        await show(row);
    else
        await editTemplate(row);
}
provide(refreshBusinessKey, () => safeLoad());
let initialized = false;
onMounted(async () => {
    try {
        await load();
    }
    catch (e) {
        const code = e?.code;
        if (code === 403 || error.value.includes('权限') || error.value.includes('职责') || error.value.includes('授权')) {
            canOffers.value = false;
            canTemplates.value = true;
            tab.value = 'templates';
            await safeLoad();
        }
    }
    initialized = true;
    await openLinkedOffer();
});
onActivated(() => {
    if (initialized) {
        safeLoad();
        openLinkedOffer();
    }
});
onDeactivated(() => { ++detailRequest; detailOpen.value = false; busy.value = false; });
watch(() => [route.path, route.query.offerId], () => {
    if (initialized)
        openLinkedOffer();
});
return {service,route,width,tab,canOffers,canTemplates,busy,error,data,condition,page,conditionFC,editorFC,options,detailOpen,detail,editing,form,internalNote,previewText,previewOpen,picker,keyword,candidates,candidateTotal,candidatePage,templateOpen,template,templateVersions,templateHistory,templatePreview,bodyEditor,templateEditor,previewHtml,templateHtml,responseOpen,response,proofs,draftFiles,labels,operations,approvalLabels,roleLabels,allowed,approvalEvent,key,config,stamp,state,cell,extract,request,load,safeLoad,switchTab,detailRequest,show,openLinkedOffer,baseInput,chooseTemplate,edit,save,preview,searchCandidates,add,select,action,record,saveResponse,upload,download,editTemplate,saveTemplate,templateStatus,vars,templatePreviewText,insertVariable,rowAction,initialized};
}
