// Mobile-owned business state. UI is implemented separately with Vant.
import {mobileDefaults,mobileModel} from '@native/logic/framework';
import { computed, onBeforeUnmount, ref, watch } from "vue";
import {dataset} from '@skzz/libs-base';
import {useDataService} from '@native/services/client';
import { ElMessage, ElMessageBox } from "@native/ui/feedback";
export function useBusinessState(__props={},__emit=()=>{}) {
const props = __props, emit = __emit;
const service = useDataService('agentList'), queue = ref({}), form = ref({}), busy = ref(false), error = ref(''), state = ref('all'), page = ref(1);
const field = computed(() => props.agent.capacityFormConfig?.[0]?.formItems?.[0]?.attrs || {});
const outcomes = { queued: '排队中', running: '执行中', completed: '已完成', succeeded: '成功', failed: '失败', timeout: '超时', unknown: '结果未知', blocked: '配置阻塞', cancelled: '已取消', stale_result: '已失效', incomplete: '回复不完整' };
const sources = { agent_debug: '交互调试', agent_test: '发布校验', candidate_resume: '简历解析', application: '招聘业务' };
let timer, disposed = false, generation = 0, lastOperation = '';
function unwrap(res, key) { const value = dataset(res, key); return value?.data ?? value; }
async function load() {
    if (disposed)
        return;
    const current = ++generation;
    try {
        const res = await service.button('queue').query({ 'agent.queue': { id: props.agent.id, page: page.value, state: state.value === 'all' ? undefined : state.value } });
        if (current === generation) {
            queue.value = unwrap(res, 'agent.queue');
            error.value = '';
            const latest = queue.value.operations?.[0], signature = latest ? `${latest.id}:${latest.state}` : '';
            if (lastOperation && signature !== lastOperation && latest && !['queued', 'running'].includes(latest.state)) {
                const detail = await service.button('detail').query({ 'agent.detail': { id: props.agent.id } });
                if (current === generation && !disposed)
                    emit('updated', unwrap(detail, 'agent.detail'));
            }
            lastOperation = signature;
        }
    }
    catch (e) {
        if (current === generation)
            error.value = e instanceof Error ? e.message : '队列读取失败';
    }
    finally {
        if (!disposed && current === generation)
            timer = setTimeout(load, 3000);
    }
}
function refresh() {
    if (timer)
        clearTimeout(timer);
    load();
}
watch(() => props.agent.id, () => { form.value = { concurrencyLimit: Number(props.agent.concurrencyLimit), capacityRevision: props.agent.capacityRevision }; page.value = 1; refresh(); }, { immediate: true });
watch(state, () => { page.value = 1; refresh(); });
onBeforeUnmount(() => {
    disposed = true;
    generation++;
    if (timer)
        clearTimeout(timer);
});
async function save() {
    if (busy.value)
        return;
    busy.value = true;
    try {
        const res = await service.button('capacitySave').exec({ 'agent.capacitySave': { id: props.agent.id, ...form.value } });
        const saved = unwrap(res, 'agent.capacitySave');
        Object.assign(form.value, { concurrencyLimit: Number(saved.concurrencyLimit), capacityRevision: saved.capacityRevision });
        emit('updated', { ...props.agent, ...saved });
        ElMessage.success('并发设置已生效');
        refresh();
    }
    catch (e) {
        ElMessage.error(e instanceof Error ? e.message : '保存失败');
    }
    finally {
        busy.value = false;
    }
}
async function action(name, task) {
    if (busy.value)
        return;
    busy.value = true;
    try {
        let input = { id: task.id, revision: task.revision };
        if (name === 'taskRetry')
            input.requestKey = crypto.randomUUID();
        if (name === 'taskReconcile') {
            const { value } = await ElMessageBox.prompt('请填写核对依据；提交表示已确认该调用可安全重试。', '核对超时或未知结果', { inputType: 'textarea', inputValidator: value => !!value?.trim() || '请填写核对依据', confirmButtonText: '确认可重试' });
            input = { ...input, note: value, safeToRetry: true };
        }
        await service.button(name).exec({ [`agent.${name}`]: input });
        ElMessage.success(name === 'taskRetry' ? '新的执行尝试已入队' : '任务记录已更新');
        refresh();
    }
    catch (e) {
        if (e !== 'cancel' && e !== 'close')
            ElMessage.error(e instanceof Error ? e.message : '任务操作未完成');
    }
    finally {
        busy.value = false;
    }
}
function time(value) { return value ? new Date(String(value)).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai' }) : ''; }
return {props,emit,service,queue,form,busy,error,state,page,field,outcomes,sources,timer,disposed,generation,lastOperation,unwrap,load,refresh,save,action,time};
}
