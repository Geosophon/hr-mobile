<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { showDialog } from 'vant'
import { useDataService } from '../services/client'
import { evolutionStates, useScreeningEvolution } from './useScreeningEvolution'
import Action from '../ui/Action.vue'
import Dialog from '../ui/Dialog.vue'
const props = defineProps<{ agent: Record<string, any> }>()
const vm = reactive(useScreeningEvolution(() => props.agent, useDataService('agentList')))
const restoreOpen = ref(false), targetVersion = ref(''), reason = ref('')
const roles: Record<string, string> = { training: '归因案例', low: '低分通过', high: '高分通过', negative: '面试不通过', outside: '其它岗位对照' }
const fields = [
  { key: 'weekday', label: '执行日（周一为1）', min: 1, max: 7 },
  { key: 'hour', label: '执行时刻（整点）', min: 0, max: 5 },
  { key: 'windowStart', label: '夜间窗口开始', min: 0, max: 5 },
  { key: 'windowEnd', label: '夜间窗口结束', min: 1, max: 6 },
  { key: 'screenThreshold', label: '初筛低于', min: 1, max: 100 },
  { key: 'interviewThreshold', label: '面试达到（百分制）', min: 1, max: 100 },
  { key: 'minSupport', label: '同方向支持人数', min: 3, max: 40 },
  { key: 'sampleLimit', label: '每批分析人数上限', min: 3, max: 40 },
  { key: 'callBudget', label: '每批请求上限', min: 1, max: 2000 }
]
async function save() { if (await vm.save()) await showDialog({ message: '复盘配置已保存' }) }
async function trigger() { if (await vm.trigger()) await showDialog({ message: '已排队，将在夜间执行' }) }
async function restore() {
  if (!targetVersion.value.trim() || !reason.value.trim()) { vm.error = '请填写历史版本ID和恢复原因'; return }
  try { if (await vm.restore(targetVersion.value.trim(), reason.value.trim())) { restoreOpen.value = false; await showDialog({ message: '恢复申请已排队，将在夜间验证' }) } }
  catch (e) { vm.error = e instanceof Error ? e.message : '恢复申请未完成' }
}
onMounted(() => vm.load(true))
</script>
<template>
  <section class="n-section">
    <p class="n-paragraph">每周分析初筛低估案例，历史回测通过后自动发布评分规则。执行时间均为北京时间，面试80分等同于十分制8分。</p>
    <van-notice-bar v-if="vm.error" :text="vm.error" wrapable />
    <van-notice-bar v-if="vm.detail.schemaReady === false" text="初筛自进化数据库升级待完成" wrapable />
    <van-notice-bar v-else-if="vm.detail.deploymentEnabled === false" text="初筛自进化服务待启用，可先保存配置" wrapable />
    <template v-if="vm.detail.config">
      <van-field label="每周复盘"><template #input><van-switch v-model="vm.form.enabled" :disabled="vm.busy" /></template></van-field>
      <van-field label="自动发布"><template #input><van-switch v-model="vm.form.autoPublish" :disabled="vm.busy" /></template></van-field>
      <van-field v-for="field in fields" :key="field.key" :label="field.label"><template #input><van-stepper v-model="vm.form[field.key]" :min="field.min" :max="field.max" integer :disabled="vm.busy" /></template></van-field>
    </template>
    <p class="n-muted">白天发起的任务排队到夜间，补跑遵守同一窗口。下次执行 {{ vm.time(vm.detail.nextDueAt) }}</p>
    <div class="n-card-actions"><Action menu-id="agentList" :button="{ buttonId: 'evolutionSave', label: '保存配置' }" :busy="vm.busy" @action="save" /><Action menu-id="agentList" :button="{ buttonId: 'evolutionTrigger', label: '排队复盘' }" :busy="vm.busy" @action="trigger" /><van-button class="n-link" @click="vm.load()">刷新进度</van-button></div>
    <h3>复盘历史</h3><p v-if="!vm.runs.datas?.length">暂无复盘记录</p>
    <article v-for="run in vm.runs.datas" :key="run.id" class="n-time-card"><strong>{{ evolutionStates[run.state] || run.state }}</strong><p>{{ vm.time(run.foundTime) }} · {{ run.callsUsed }}次请求</p><p class="n-paragraph">{{ run.errorMessage }}</p><Action menu-id="agentList" :button="{ buttonId: 'evolutionRunDetail', label: '查看复盘' }" :busy="vm.busy" @action="vm.show(run)" /></article>
    <van-pagination v-if="Number(vm.runs.total) > 20" v-model="vm.page" :total-items="Number(vm.runs.total)" :items-per-page="20" mode="simple" @change="vm.load()" />
    <section v-if="vm.selected" class="n-section"><h3>本期复盘</h3><p>{{ evolutionStates[vm.selected.state] || vm.selected.state }} · {{ vm.selected.errorMessage }}</p>
      <article v-for="finding in vm.selected.report?.findings || []" :key="finding.caseId" class="n-time-card"><strong>案例{{ finding.caseId }}</strong><p class="n-paragraph">{{ finding.reason }}</p><blockquote v-for="(evidence, index) in finding.evidence" :key="index">{{ evidence.quote }}</blockquote></article>
      <article v-for="(rule, index) in vm.selected.report?.rules || []" :key="index" class="n-time-card"><strong>拟采用规则</strong><p class="n-paragraph">{{ rule.text }}</p><p>支持案例 {{ rule.supportCaseIds.join('、') }}</p></article>
      <details><summary>本期案例与回测</summary><article v-for="sample in vm.selected.cases || []" :key="sample.id" class="n-time-card"><strong>{{ roles[sample.role] }} · {{ sample.snapshot.input?.job?.title }}</strong><p>初筛{{ sample.snapshot.screenScore }} / 100，面试{{ sample.snapshot.interviewScore }} / 100</p><p class="n-paragraph">{{ sample.snapshot.screenReport?.summary }}</p><p class="n-paragraph">{{ sample.snapshot.interview?.content }}</p></article><article v-for="model in vm.selected.result?.models || []" :key="model.modelId" class="n-time-card"><strong>{{ model.valid ? '回测通过' : '回测未通过' }}</strong><p v-for="issue in model.issues || []" :key="issue">{{ issue }}</p><p v-for="item in model.details || []" :key="item.caseId">案例{{ item.caseId }} · {{ roles[item.role] }} · {{ item.before }}分 → {{ item.after }}分</p></article></details>
      <details><summary>已搜集案例</summary><article v-for="sample in vm.selected.pool || []" :key="sample.id" class="n-time-card"><p>投递{{ sample.applicationRecordId }} · 初筛{{ sample.snapshot.screenScore ?? '待核实' }}分 · 面试{{ sample.snapshot.interviewScore ?? '待核实' }}分</p><p>{{ sample.snapshot.issues?.join('，') || '资料关联完整' }}</p></article><van-pagination v-model="vm.poolPage" :total-items="Number(vm.selected.poolTotal)" :items-per-page="20" mode="simple" @change="vm.show(vm.selected!, vm.poolPage)" /></details>
      <details><summary>提示词版本对照</summary><h4>原版</h4><pre class="evolution-prompt">{{ vm.selected.baselinePrompt }}</pre><h4>修订版</h4><pre class="evolution-prompt">{{ vm.selected.candidatePrompt || '本期尚无候选修订' }}</pre></details>
    </section>
    <van-button class="n-link" @click="restoreOpen = true">恢复历史版本</van-button>
    <Dialog v-model="restoreOpen" title="恢复历史版本"><p class="n-paragraph">从智能体版本历史选择版本ID，系统将在夜间校验并生成新的发布记录。</p><van-field v-model="targetVersion" label="历史版本ID" /><van-field v-model="reason" label="恢复原因" type="textarea" :maxlength="1000" /><Action menu-id="agentList" :button="{ buttonId: 'evolutionRestore', label: '排队恢复版本' }" :busy="vm.busy" @action="restore" /></Dialog>
  </section>
</template>
<style scoped>.evolution-prompt{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:12px}blockquote{margin:8px 0;padding-left:10px;border-left:3px solid var(--van-border-color);font-size:13px}details{margin:16px 0}</style>
