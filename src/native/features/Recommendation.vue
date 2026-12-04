<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/recruitment/applications/JobRecommendationPanel.state.js';import Dialog from '../ui/Dialog.vue';import Selector from '../ui/Selector.vue';import Record from '../ui/Record.vue'
const props=defineProps<{open:boolean;application:any;jobs:any[]}>(),emit=defineEmits(['update:open','changed']),vm:any=reactive(useBusinessState(props,emit))
</script>
<template>
 <Dialog :model-value="open" title="推荐其他职位" :busy="vm.submitting" @update:model-value="emit('update:open',$event)">
  <van-notice-bar v-if="vm.error" :text="vm.error" wrapable/>
  <p>可直接人工选择职位并保存，也可比较1至3个在招职位。储备阶段支持重新推荐及人工转岗。</p>
  <van-notice-bar v-if="vm.reviewable&&vm.record?.recommendation?.blockedReason" :text="vm.record.recommendation.blockedReason" wrapable/>
  <section class="n-section">
   <h3>人工选择职位</h3>
   <Selector v-model="vm.directJobId" label="调整为" :options="vm.eligible" :disabled="vm.loading||!vm.selectable||vm.submitting"/>
   <p>保存后重新初筛并从首轮面试开始，原初筛和面试记录保留。</p>
   <van-button type="primary" :loading="vm.submitting" :disabled="vm.loading||!vm.selectable||!vm.directJobId" @click="vm.saveDirectJob">保存职位并重新初筛</van-button>
  </section>
  <h3>智能推荐职位</h3>
  <Selector v-model="vm.selected" label="参与推荐的职位（最多3个）" multiple :max="3" :options="vm.eligible" :disabled="vm.loading||!vm.reviewable||vm.active||vm.submitting"/>
  <Selector v-model="vm.selectionMode" label="推荐方式" :options="vm.automaticAllowed?[{value:'auto',label:'自动选择最匹配职位'},{value:'manual',label:'人工判定'}]:[{value:'manual',label:'人工判定'}]" :disabled="vm.loading||!vm.reviewable||vm.active||vm.submitting"/>
  <p v-if="vm.selectionMode==='auto'">完成后自动替换当前职位并重新初筛。</p>
  <p v-else>推荐完成后先查看结果，符合转岗条件时确认采用职位，重新初筛并从首轮面试开始。原初筛和面试记录保留。</p>
  <van-button class="n-link" :loading="vm.loading" :disabled="vm.submitting" @click="vm.reload">刷新推荐记录</van-button>
  <section v-for="execution in vm.results" :key="execution.id" class="n-section">
   <Record :value="execution"/>
   <template v-for="job in execution.report?.rankings||[]" :key="job.jobId">
    <van-button v-if="vm.selectable&&!vm.active&&execution.state==='succeeded'&&String(execution.sourceRevision)===String(vm.record?.revision)&&execution.report?.selection?.state!=='applied'" class="n-link" :loading="vm.submitting" @click="vm.selectJob(execution,job)">采用 {{job.title||job.jobTitle||'该职位'}} 并重新初筛</van-button>
   </template>
  </section>
  <template #footer><van-button type="primary" :loading="vm.active||vm.submitting" :disabled="vm.loading||!vm.selected.length||vm.selected.length>3||!vm.reviewable" @click="vm.submit">开始推荐</van-button></template>
 </Dialog>
</template>
