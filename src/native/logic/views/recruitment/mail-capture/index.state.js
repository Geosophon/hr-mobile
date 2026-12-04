// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, onMounted, provide, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { useWindowSize } from "@vueuse/core";
import { FormConfig } from "@native/logic/framework";
import {Constant,dataset,resolveDataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
import { refreshBusinessKey } from "@native/logic/presentation";
import { captureSearchParams, intakeGroups } from "./mailCapture";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const service = useDataService('mailCaptureList'), router = useRouter(), data = ref({}), autoRefresh = ref(true), refreshSeconds = ref(5), lastRefresh = ref(''), error = ref(''), page = ref({ page: 1, pageSize: 20 }), condition = ref({}), conditionFC = ref(new FormConfig([])), detail = ref(), opened = ref(false), acting = ref(false), parts = ref([]), jobOptions = ref([]), jobs = ref({}), preview = ref(false), previewId = ref('');
const { width } = useWindowSize();
const groups = computed(() => Array.from(new Set(parts.value.filter(p => p.available && p.group).map(p => p.group))));
const previewFiles = computed(() => parts.value.filter(p => p.available && (!previewId.value || p.id === previewId.value)).map(p => ({ assetId: p.id, fileName: p.fileName })));
const frozen = computed(() => !!detail.value?.transferManifest?.fingerprint);
const transferredGroups = computed(() => detail.value?.transferManifest?.groups || []);
let alive = true, sequence = 0, detailSequence = 0, pendingLoads = 0, timer;
function unwrap(res, key) { const value = dataset(res, key); return value?.data ?? value; }
async function load() {
    if (!alive)
        return;
    const generation = ++sequence;
    pendingLoads++;
    error.value = '';
    try {
        const res = await service.button('search').query({ 'mailCapture.list': { ...captureSearchParams(condition.value), ...page.value, requireConfig: Constant.RequireAllConfig } });
        if (alive && generation === sequence) {
            data.value = resolveDataset(res, 'mailCapture.list');
            conditionFC.value = FormConfig.fromRows(data.value.conditionFormConfig || []);
            lastRefresh.value = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date());
        }
    }
    catch (e) {
        if (alive && generation === sequence)
            error.value = e instanceof Error ? e.message : '采集列表读取失败';
    }
    finally {
        pendingLoads--;
    }
}
function search() { page.value.page = 1; void load(); }
async function show(row) {
    if (acting.value)
        return;
    const generation = ++detailSequence;
    acting.value = true;
    try {
        const value = unwrap(await service.button('detail').query({ 'mailCapture.detail': { id: row.id } }), 'mailCapture.detail');
        if (!alive || generation !== detailSequence)
            return;
        detail.value = value;
        const existingGroups = value.transferManifest?.groups || [];
        parts.value = (value.parts || []).map((p, index) => ({ id: String(p.id), available: !!p.available, fileName: p.fileName, group: existingGroups.length ? (existingGroups.findIndex(g => g.partIds.includes(String(p.id))) >= 0 ? String(existingGroups.findIndex(g => g.partIds.includes(String(p.id))) + 1) : '') : (p.available ? String(index + 1) : '') }));
        const values = unwrap(await service.button('jobs').query({ 'mailCapture.jobs': {} }), 'mailCapture.jobs');
        if (!alive || generation !== detailSequence)
            return;
        jobOptions.value = values || [];
        jobs.value = {};
        const hinted = String(value.classificationResult?.suggestedJobText || '');
        const matches = jobOptions.value.filter(job => String(value.subject).includes(String(job.label)) || hinted === String(job.label));
        if (matches.length === 1)
            for (const group of groups.value)
                jobs.value[group] = String(matches[0].value);
        opened.value = true;
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '采集详情读取失败');
    }
    finally {
        acting.value = false;
    }
}
async function action(name, decision) {
    if (!detail.value || acting.value)
        return;
    acting.value = true;
    try {
        const input = { id: detail.value.id, expectedRevision: detail.value.revision };
        if (name === 'judge') {
            const result = await ElMessageBox.prompt('请填写本次人工判断的依据', '人工判断', { inputValidator: value => !!value?.trim() || '请填写判断理由' });
            input.decision = decision;
            input.reason = result.value;
        }
        if (name === 'retry' && detail.value.state === 'unknown') {
            await ElMessageBox.confirm('原模型调用结果未知。请核查调用记录，确认重新尝试可能再次调用模型。', '结果核查', { type: 'warning' });
            input.confirmed = true;
        }
        const next = unwrap(await service.button(name).exec({ [`mailCapture.${name}`]: input }), `mailCapture.${name}`);
        detail.value = next;
        ElMessage.success('处理已登记');
        await load();
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close')
            ElMessage.error(e instanceof Error ? e.message : '操作未完成');
    }
    finally {
        acting.value = false;
    }
}
async function transfer() {
    if (!detail.value || acting.value)
        return;
    acting.value = true;
    try {
        const existing = detail.value.transferManifest;
        const selection = frozen.value ? { groups: existing.groups.map((g) => ({ jobId: g.jobId, partIds: g.partIds })), excludedPartIds: existing.excluded } : intakeGroups(parts.value, jobs.value);
        await ElMessageBox.confirm('确认附件分组、页序和应聘岗位后转入收录。后台解析完成后，还须在投递管理核对并确认收录，才会生成正式投递。', '转入收录');
        const next = unwrap(await service.button('transfer').exec({ 'mailCapture.transfer': { id: detail.value.id, expectedRevision: detail.value.revision, ...selection, idempotencyKey: existing?.requestKey || `mail-${detail.value.id}-${detail.value.revision}` } }, { requestTimeout: 180000 }), 'mailCapture.transfer');
        detail.value = next;
        ElMessage.success('转入结果已保存，可进入投递管理核对简历');
        await load();
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close') {
            ElMessage.error(e instanceof Error ? e.message : '转入未完成，可刷新后恢复原清单');
            if (detail.value) {
                detail.value = unwrap(await service.button('detail').query({ 'mailCapture.detail': { id: detail.value.id } }), 'mailCapture.detail');
            }
        }
    }
    finally {
        acting.value = false;
    }
}
function move(index, direction) {
    const next = index + direction;
    if (next < 0 || next >= parts.value.length || frozen.value)
        return;
    const row = parts.value.splice(index, 1)[0];
    parts.value.splice(next, 0, row);
}
function openIntake(group) { router.push({ path: '/recruitment/applications', query: { offlineId: String(group.offlineId) } }); }
function scheduleRefresh() {
    if (timer)
        clearTimeout(timer);
    timer = undefined;
    if (!alive || !autoRefresh.value)
        return;
    const seconds = Number(refreshSeconds.value);
    if (!Number.isInteger(seconds) || seconds < 1 || seconds > 3600)
        return;
    timer = setTimeout(async () => {
        timer = undefined;
        if (alive && autoRefresh.value && !opened.value && !acting.value && pendingLoads === 0)
            await load();
        scheduleRefresh();
    }, seconds * 1000);
}
watch([autoRefresh, refreshSeconds], scheduleRefresh);
onMounted(() => { void load(); scheduleRefresh(); });
onBeforeUnmount(() => {
    alive = false;
    sequence++;
    detailSequence++;
    if (timer)
        clearTimeout(timer);
});
provide(refreshBusinessKey, load);
return {service,router,data,autoRefresh,refreshSeconds,lastRefresh,error,page,condition,conditionFC,detail,opened,acting,parts,jobOptions,jobs,preview,previewId,width,groups,previewFiles,frozen,transferredGroups,alive,sequence,detailSequence,pendingLoads,timer,unwrap,load,search,show,action,transfer,move,openIntake,scheduleRefresh};
}
