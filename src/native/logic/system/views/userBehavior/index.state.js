// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onMounted, reactive, ref, watch } from "vue";
import { ElMessage } from "@native/ui/feedback";
import {useDataService} from '@native/services/client';
import { ACTION_TAG_TYPE, formatCount, } from "./mock";
export function useBusinessState(__props={},__emit=()=>{}) {
void 0;
const KPI_DATASET = 'userBehavior.kpi';
const SEARCH_STATS_DATASET = 'userBehavior.searchStats';
const PAGE_STATS_DATASET = 'userBehavior.pageStats';
const DATASET_STATS_DATASET = 'userBehavior.datasetStats';
const MODEL_STATS_DATASET = 'userBehavior.modelStats';
const DETAIL_DATASET = 'userBehavior.detail';
const EMPTY_KPI = {
    rangeDays: 30,
    activeUsers: 0,
    searchCount: 0,
    searchClickRate: 0,
    pageViews: 0,
    avgStayMs: 0,
    avgStayText: '0分0秒',
    datasetViews: 0,
    datasetDownloads: 0,
    modelCalls: 0,
    modelSuccessRate: 0,
    reportCount: 0,
};
const dataService = useDataService();
const range = ref(30);
const activeTab = ref('search');
const kpiLoading = ref(false);
const kpiData = ref({ ...EMPTY_KPI });
const hotKeywords = ref([]);
const filterRanks = ref([]);
const searchEffects = ref([]);
const pageVisits = ref([]);
const datasetRows = ref([]);
const datasetTotal = ref(0);
const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];
const datasetPage = ref(1);
const datasetPageSize = ref(10);
const datasetLoading = ref(false);
const modelRows = ref([]);
const reportActions = ref([]);
const modelTotal = ref(0);
const modelPage = ref(1);
const modelPageSize = ref(10);
const modelLoading = ref(false);
const detailRows = ref([]);
const detailTotal = ref(0);
const detailPage = ref(1);
const detailPageSize = ref(10);
const detailLoading = ref(false);
let datasetReqId = 0;
let modelReqId = 0;
let detailReqId = 0;
let pagerSilent = false;
const kpis = computed(() => toKpiCards(kpiData.value, range.value));
const maxKeyword = computed(() => hotKeywords.value[0]?.count || 1);
function formatRate(rate) {
    return `${(Number(rate) * 100).toFixed(1)}%`;
}
function toNumber(value) {
    const n = Number(value);
    return Number.isFinite(n) ? n : 0;
}
function normalizePage(page, fallback = 1) {
    const n = Math.trunc(toNumber(page));
    return n >= 1 ? n : fallback;
}
function setPagerPage(target, page) {
    pagerSilent = true;
    target.value = page;
    pagerSilent = false;
}
function normalizePageSize(pageSize, fallback = 10) {
    const n = Math.trunc(toNumber(pageSize));
    return PAGE_SIZE_OPTIONS.includes(n) ? n : fallback;
}
function setPagerSize(target, pageSize) {
    pagerSilent = true;
    target.value = pageSize;
    pagerSilent = false;
}
function toKpiCards(data, days) {
    const label = `近${days}天`;
    return [
        { label: '活跃用户', value: formatCount(toNumber(data.activeUsers)), hint: `${label}访问用户` },
        { label: '搜索次数', value: formatCount(toNumber(data.searchCount)), hint: `结果点击率 ${formatRate(data.searchClickRate)}` },
        { label: '页面浏览量', value: formatCount(toNumber(data.pageViews)), hint: `平均停留 ${data.avgStayText || '0分0秒'}` },
        { label: '数据集浏览', value: formatCount(toNumber(data.datasetViews)), hint: `下载 ${formatCount(toNumber(data.datasetDownloads))} 次` },
        { label: '模型调用', value: formatCount(toNumber(data.modelCalls)), hint: `完成率 ${formatRate(data.modelSuccessRate)}` },
        { label: '成果报告生成', value: formatCount(toNumber(data.reportCount)), hint: `${label}生成次数` },
    ];
}
function unwrapPayload(res, datasetKey) {
    const root = res;
    const keyed = [
        root?.[datasetKey],
        root?.[datasetKey]?.data,
        root?.data?.[datasetKey],
        root?.data?.[datasetKey]?.data,
        root?.result?.[datasetKey],
        root?.result?.[datasetKey]?.data,
    ].find((item) => item != null && typeof item === 'object');
    if (keyed)
        return keyed;
    const fallbacks = [root?.data, root?.result, root];
    return fallbacks.find((item) => {
        if (item == null || typeof item !== 'object' || Array.isArray(item))
            return false;
        return (!('userBehavior.kpi' in item) &&
            !('userBehavior.searchStats' in item) &&
            !('userBehavior.pageStats' in item) &&
            !('userBehavior.datasetStats' in item) &&
            !('userBehavior.modelStats' in item) &&
            !('userBehavior.detail' in item));
    });
}
function toHotKeywords(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row) => {
        const item = row;
        return {
            name: String(item.name || item.keyword || ''),
            count: toNumber(item.count),
        };
    })
        .filter((item) => item.name);
}
function toFilterRanks(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row, index) => {
        const item = row;
        return {
            rank: toNumber(item.rank) || index + 1,
            dimension: String(item.dimension || ''),
            condition: String(item.condition || ''),
            count: toNumber(item.count),
        };
    })
        .filter((item) => item.dimension && item.condition);
}
function toSearchEffects(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row) => {
        const item = row;
        const clickRate = item.clickRate;
        return {
            keyword: String(item.keyword || ''),
            searchCount: toNumber(item.searchCount),
            filterCount: toNumber(item.filterCount),
            clickCount: toNumber(item.clickCount),
            clickRate: typeof clickRate === 'string' && clickRate ? clickRate : formatRate(toNumber(clickRate)),
            emptyCount: toNumber(item.emptyCount),
            lastSearchAt: String(item.lastSearchAt || ''),
        };
    })
        .filter((item) => item.keyword);
}
function toPageVisits(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row) => {
        const item = row;
        const bounceRate = item.bounceRate;
        return {
            page: String(item.page || ''),
            visitCount: toNumber(item.visitCount),
            visitorCount: toNumber(item.visitorCount),
            avgStay: String(item.avgStay || '0分0秒'),
            bounceRate: typeof bounceRate === 'string' && bounceRate ? bounceRate : formatRate(toNumber(bounceRate)),
        };
    })
        .filter((item) => item.page);
}
function toDatasetRows(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row) => {
        const item = row;
        return {
            name: String(item.name || item.objectName || ''),
            topic: String(item.topic || '') || '-',
            viewCount: toNumber(item.viewCount),
            visitorCount: toNumber(item.visitorCount),
            downloadCount: toNumber(item.downloadCount),
            downloadUserCount: toNumber(item.downloadUserCount),
        };
    })
        .filter((item) => item.name);
}
function toModelRows(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows
        .map((row) => {
        const item = row;
        const sources = Array.isArray(item.sources)
            ? item.sources.map((src) => String(src || '').trim()).filter(Boolean)
            : [];
        return {
            name: String(item.name || item.modelName || item.modelKey || '-'),
            callCount: toNumber(item.callCount),
            userCount: toNumber(item.userCount),
            successRate: String(item.successRate || '0.0%'),
            avgDuration: String(item.avgDuration || '-'),
            sources,
            reportCount: toNumber(item.reportCount),
        };
    })
        .filter((item) => item.name);
}
function toReportActions(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows.map((row, index) => {
        const item = row;
        return {
            rank: toNumber(item.rank) || index + 1,
            action: String(item.action || ''),
            count: toNumber(item.count),
            reportCount: toNumber(item.reportCount),
            userCount: toNumber(item.userCount),
            desc: String(item.desc || ''),
        };
    });
}
function toDetailRows(rows) {
    if (!Array.isArray(rows))
        return [];
    return rows.map((row) => {
        const item = row;
        const time = String(item.time || '');
        return {
            time,
            userId: String(item.userId ?? ''),
            username: String(item.username || ''),
            action: String(item.action || item.actionType || ''),
            object: String(item.object || ''),
            content: String(item.content || '-'),
            result: String(item.result || '-'),
            date: time.slice(0, 10),
        };
    });
}
function resetSearchStats() {
    hotKeywords.value = [];
    filterRanks.value = [];
    searchEffects.value = [];
    pageVisits.value = [];
    datasetRows.value = [];
    datasetTotal.value = 0;
    modelRows.value = [];
    reportActions.value = [];
    modelTotal.value = 0;
    detailRows.value = [];
    detailTotal.value = 0;
}
function applyDatasetPayload(payload, page) {
    datasetRows.value = toDatasetRows(payload?.datasetRows);
    datasetTotal.value = toNumber(payload?.total);
    setPagerPage(datasetPage, normalizePage(page, 1));
    if (payload?.pageSize != null) {
        setPagerSize(datasetPageSize, normalizePageSize(payload.pageSize, datasetPageSize.value));
    }
}
function applyModelPayload(payload, page) {
    modelRows.value = toModelRows(payload?.modelRows);
    reportActions.value = toReportActions(payload?.reportActions);
    modelTotal.value = toNumber(payload?.total);
    setPagerPage(modelPage, normalizePage(page, 1));
    if (payload?.pageSize != null) {
        setPagerSize(modelPageSize, normalizePageSize(payload.pageSize, modelPageSize.value));
    }
}
function applyDetailPayload(payload, page) {
    detailRows.value = toDetailRows(payload?.detailRows);
    detailTotal.value = toNumber(payload?.total);
    setPagerPage(detailPage, normalizePage(page, 1));
    if (payload?.pageSize != null) {
        setPagerSize(detailPageSize, normalizePageSize(payload.pageSize, detailPageSize.value));
    }
}
function detailQueryParam(page = detailPage.value) {
    return {
        rangeDays: range.value,
        userId: filter.userId.trim() || undefined,
        username: filter.username.trim() || undefined,
        actionType: filter.action || undefined,
        startDate: filter.startDate || undefined,
        endDate: filter.endDate || undefined,
        page,
        pageSize: detailPageSize.value,
    };
}
async function loadDatasetStats(page = datasetPage.value) {
    const currentPage = normalizePage(page, datasetPage.value);
    const reqId = ++datasetReqId;
    setPagerPage(datasetPage, currentPage);
    datasetLoading.value = true;
    try {
        const res = await dataService.button('search').query({
            [DATASET_STATS_DATASET]: {
                rangeDays: range.value,
                page: currentPage,
                pageSize: datasetPageSize.value,
            },
        });
        if (reqId !== datasetReqId)
            return false;
        applyDatasetPayload(unwrapPayload(res, DATASET_STATS_DATASET), currentPage);
        return true;
    }
    catch (error) {
        if (reqId !== datasetReqId)
            return false;
        datasetRows.value = [];
        datasetTotal.value = 0;
        ElMessage.error(error?.message || '数据集行为加载失败');
        return false;
    }
    finally {
        if (reqId === datasetReqId)
            datasetLoading.value = false;
    }
}
async function loadModelStats(page = modelPage.value) {
    const currentPage = normalizePage(page, modelPage.value);
    const reqId = ++modelReqId;
    setPagerPage(modelPage, currentPage);
    modelLoading.value = true;
    try {
        const res = await dataService.button('search').query({
            [MODEL_STATS_DATASET]: {
                rangeDays: range.value,
                page: currentPage,
                pageSize: modelPageSize.value,
            },
        });
        if (reqId !== modelReqId)
            return false;
        applyModelPayload(unwrapPayload(res, MODEL_STATS_DATASET), currentPage);
        return true;
    }
    catch (error) {
        if (reqId !== modelReqId)
            return false;
        modelRows.value = [];
        reportActions.value = [];
        modelTotal.value = 0;
        ElMessage.error(error?.message || '模型使用加载失败');
        return false;
    }
    finally {
        if (reqId === modelReqId)
            modelLoading.value = false;
    }
}
async function loadDetail(page = detailPage.value) {
    const currentPage = normalizePage(page, detailPage.value);
    const reqId = ++detailReqId;
    setPagerPage(detailPage, currentPage);
    detailLoading.value = true;
    try {
        const res = await dataService.button('search').query({
            [DETAIL_DATASET]: detailQueryParam(currentPage),
        });
        if (reqId !== detailReqId)
            return false;
        applyDetailPayload(unwrapPayload(res, DETAIL_DATASET), currentPage);
        return true;
    }
    catch (error) {
        if (reqId !== detailReqId)
            return false;
        detailRows.value = [];
        detailTotal.value = 0;
        ElMessage.error(error?.message || '行为明细加载失败');
        return false;
    }
    finally {
        if (reqId === detailReqId)
            detailLoading.value = false;
    }
}
function onDatasetPageChange(page) {
    if (pagerSilent)
        return;
    void loadDatasetStats(page);
}
function onDatasetPageSizeChange(size) {
    if (pagerSilent)
        return;
    setPagerSize(datasetPageSize, normalizePageSize(size, datasetPageSize.value));
    void loadDatasetStats(1);
}
function onModelPageChange(page) {
    if (pagerSilent)
        return;
    void loadModelStats(page);
}
function onModelPageSizeChange(size) {
    if (pagerSilent)
        return;
    setPagerSize(modelPageSize, normalizePageSize(size, modelPageSize.value));
    void loadModelStats(1);
}
function onDetailPageChange(page) {
    if (pagerSilent)
        return;
    void loadDetail(page);
}
function onDetailPageSizeChange(size) {
    if (pagerSilent)
        return;
    setPagerSize(detailPageSize, normalizePageSize(size, detailPageSize.value));
    void loadDetail(1);
}
async function loadDashboard() {
    const dsId = ++datasetReqId;
    const mdId = ++modelReqId;
    const dtId = ++detailReqId;
    kpiLoading.value = true;
    datasetLoading.value = true;
    modelLoading.value = true;
    detailLoading.value = true;
    setPagerPage(datasetPage, 1);
    setPagerPage(modelPage, 1);
    setPagerPage(detailPage, 1);
    try {
        const res = await dataService.button('search').query({
            [KPI_DATASET]: { rangeDays: range.value },
            [SEARCH_STATS_DATASET]: { rangeDays: range.value },
            [PAGE_STATS_DATASET]: { rangeDays: range.value },
            [DATASET_STATS_DATASET]: {
                rangeDays: range.value,
                page: 1,
                pageSize: datasetPageSize.value,
            },
            [MODEL_STATS_DATASET]: {
                rangeDays: range.value,
                page: 1,
                pageSize: modelPageSize.value,
            },
            [DETAIL_DATASET]: detailQueryParam(1),
        });
        const kpiPayload = unwrapPayload(res, KPI_DATASET);
        kpiData.value = {
            ...EMPTY_KPI,
            ...kpiPayload,
            rangeDays: toNumber(kpiPayload?.rangeDays) || range.value,
            activeUsers: toNumber(kpiPayload?.activeUsers),
            searchCount: toNumber(kpiPayload?.searchCount),
            searchClickRate: toNumber(kpiPayload?.searchClickRate),
            pageViews: toNumber(kpiPayload?.pageViews),
            avgStayMs: toNumber(kpiPayload?.avgStayMs),
            avgStayText: kpiPayload?.avgStayText || '0分0秒',
            datasetViews: toNumber(kpiPayload?.datasetViews),
            datasetDownloads: toNumber(kpiPayload?.datasetDownloads),
            modelCalls: toNumber(kpiPayload?.modelCalls),
            modelSuccessRate: toNumber(kpiPayload?.modelSuccessRate),
            reportCount: toNumber(kpiPayload?.reportCount),
        };
        const statsPayload = unwrapPayload(res, SEARCH_STATS_DATASET);
        hotKeywords.value = toHotKeywords(statsPayload?.hotKeywords);
        filterRanks.value = toFilterRanks(statsPayload?.filterRanks);
        searchEffects.value = toSearchEffects(statsPayload?.searchEffects);
        const pagePayload = unwrapPayload(res, PAGE_STATS_DATASET);
        pageVisits.value = toPageVisits(pagePayload?.pageVisits);
        if (dsId === datasetReqId) {
            applyDatasetPayload(unwrapPayload(res, DATASET_STATS_DATASET), 1);
        }
        if (mdId === modelReqId) {
            applyModelPayload(unwrapPayload(res, MODEL_STATS_DATASET), 1);
        }
        if (dtId === detailReqId) {
            applyDetailPayload(unwrapPayload(res, DETAIL_DATASET), 1);
        }
        return true;
    }
    catch (error) {
        kpiData.value = { ...EMPTY_KPI, rangeDays: range.value };
        resetSearchStats();
        ElMessage.error(error?.message || '行为分析加载失败');
        return false;
    }
    finally {
        kpiLoading.value = false;
        if (dsId === datasetReqId)
            datasetLoading.value = false;
        if (mdId === modelReqId)
            modelLoading.value = false;
        if (dtId === detailReqId)
            detailLoading.value = false;
    }
}
const filter = reactive({
    userId: '',
    username: '',
    action: '',
    startDate: '',
    endDate: '',
});
function barWidth(count) {
    return `${Math.max(8, Math.round((count / maxKeyword.value) * 100))}%`;
}
function tagType(action) {
    return ACTION_TAG_TYPE[action] || undefined;
}
async function resetDetailFilter() {
    filter.userId = '';
    filter.username = '';
    filter.action = '';
    filter.startDate = '';
    filter.endDate = '';
    await loadDetail(1);
}
async function refresh() {
    const ok = await loadDashboard();
    if (ok) {
        ElMessage.success('行为分析数据已刷新');
    }
}
async function queryDetail() {
    const ok = await loadDetail(1);
    if (ok) {
        ElMessage.success('查询完成');
    }
}
watch(range, () => {
    void loadDashboard();
});
onMounted(() => {
    void loadDashboard();
});
return {KPI_DATASET,SEARCH_STATS_DATASET,PAGE_STATS_DATASET,DATASET_STATS_DATASET,MODEL_STATS_DATASET,DETAIL_DATASET,EMPTY_KPI,dataService,range,activeTab,kpiLoading,kpiData,hotKeywords,filterRanks,searchEffects,pageVisits,datasetRows,datasetTotal,PAGE_SIZE_OPTIONS,datasetPage,datasetPageSize,datasetLoading,modelRows,reportActions,modelTotal,modelPage,modelPageSize,modelLoading,detailRows,detailTotal,detailPage,detailPageSize,detailLoading,datasetReqId,modelReqId,detailReqId,pagerSilent,kpis,maxKeyword,formatRate,toNumber,normalizePage,setPagerPage,normalizePageSize,setPagerSize,toKpiCards,unwrapPayload,toHotKeywords,toFilterRanks,toSearchEffects,toPageVisits,toDatasetRows,toModelRows,toReportActions,toDetailRows,resetSearchStats,applyDatasetPayload,applyModelPayload,applyDetailPayload,detailQueryParam,loadDatasetStats,loadModelStats,loadDetail,onDatasetPageChange,onDatasetPageSizeChange,onModelPageChange,onModelPageSizeChange,onDetailPageChange,onDetailPageSizeChange,loadDashboard,filter,barWidth,tagType,resetDetailFilter,refresh,queryDetail};
}
