// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { onMounted, onBeforeUnmount, ref, computed } from "vue";
import {dataset,useMenuStore} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { useRouter } from "vue-router";
export function useBusinessState(__props={},__emit=()=>{}) {
const funnel = ref(), error = ref(false), loading = ref(false);
const router = useRouter(), menus = useMenuStore();
const shortcuts = computed(() => (menus.getMenuTree || []).flatMap((m) => m.children || []).filter((m) => !Number(m.isHidden || m.meta?.isHidden || 0)).map((m) => ({ title: m.menuName || m.meta?.title, path: m.routerPath || m.path })));
const summary = computed(() => funnel.value?.summary);
const todos = computed(() => funnel.value?.todos);
const personal = computed(() => funnel.value?.scope === '本人面试任务');
const personalMetrics = [
    { key: 'pendingConfirmation', title: '待确认时间', note: '等待本人确认面试时间' },
    { key: 'awaitingCandidate', title: '待应聘者确认', note: '本人已确认，等待应聘者' },
    { key: 'pendingInterview', title: '待面试', note: '已确认，尚未完成' },
    { key: 'pendingEvaluation', title: '待评价', note: '面试完成，待提交评价' },
];
function count(value) { return value == null ? '—' : Number(value).toLocaleString('zh-CN'); }
function roundLabel(value) { const round = Number(value); return round === 1 ? '初面' : round === 2 ? '二面' : round === 3 ? '三面' : `第${round}轮面试`; }
function appointmentState(value) { return { confirmed: '已确认', completed: '已完成', no_show: '未参加' }[value] || value; }
function funnelWidth(count) { const total = Number(funnel.value?.funnel?.[0]?.count || 0); return total ? Math.min(100, Number(count) / total * 100) + '%' : '0%'; }
async function load() {
    loading.value = true;
    error.value = false;
    try {
        const response = await useDataService('dashboard').button('search').query({ 'recruitment.dashboard': {} });
        const counters = dataset(response, 'recruitment.dashboard');
        const value = counters?.data ?? counters;
        if (!value || !Array.isArray(value.stages))
            throw new Error('招聘统计响应不完整');
        funnel.value = value;
    }
    catch {
        funnel.value = undefined;
        error.value = true;
    }
    finally {
        loading.value = false;
    }
}
onMounted(() => { load(); window.addEventListener('hr:refresh-page', load); });
onBeforeUnmount(() => window.removeEventListener('hr:refresh-page', load));
return {funnel,error,loading,router,menus,shortcuts,summary,todos,personal,personalMetrics,count,roundLabel,appointmentState,funnelWidth,load};
}
