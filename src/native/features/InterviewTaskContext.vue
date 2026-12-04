<script setup lang="ts">
import {computed} from 'vue'
import {conclusionSummary} from '../logic/views/recruitment/applications/conclusionSummary'
import {evaluationFactors} from '../logic/views/recruitment/evaluationTemplate'
import Record from '../ui/Record.vue'
const props=defineProps<{record:any}>()
const summaries=computed(()=>conclusionSummary({...props.record,snapshot:{job:props.record.job}}))
const interviews=computed(()=>summaries.value.filter(item=>item.target.startsWith('interview-')).map(item=>({...item,record:(props.record.interviewRecords||[]).find((row:any)=>`interview-${row.id}`===item.target)})))
const screens=computed(()=>summaries.value.filter(item=>item.target.startsWith('screen')))
const latest=computed(()=>(props.record.ai||[]).find((row:any)=>row.kind==='screen'))
const recommendations=computed(()=>(props.record.ai||[]).filter((row:any)=>row.kind==='recommend'))
const states:Record<string,string>={pending:'等待推荐',running:'正在比较职位',retry_wait:'等待重试',succeeded:'推荐已完成',blocked:'待配置',failed:'推荐未完成',unknown:'结果待核查',cancelled:'任务已取消'}
const evaluationLabels={...Object.fromEntries(evaluationFactors.map(item=>[item.key,item.label])),score:'评分（满分10分）',jobResponsibilities:'岗位实际职责',workYears:'工作年限',evaluatorName:'评价人',evaluatorTitle:'评价人职务',interviewTime:'面试时间',suggestedLevel:'建议职级',suggestedSalary:'建议薪资',suggestedSalaryAmount:'建议薪资金额（元）',suggestedSalaryPeriod:'薪资周期'}
function screening(target:string){return target.startsWith('screen-review-')?(props.record.events||[]).find((row:any)=>`screen-review-${row.id}`===target):latest.value&&['succeeded','needs_review'].includes(latest.value.state)?{...latest.value.report,finalScore:props.record.screeningScore?.finalScore}:{state:latest.value?.state,errorMessage:latest.value?.errorMessage}}
function recommendation(row:any){const selection=row.report?.selection,first=row.state==='succeeded'?row.report?.rankings?.[0]:undefined;return selection?.state==='applied'?`已选择：${selection.jobTitle||'推荐岗位'}`:first?`首选：${first.jobTitle||'职位'}${first.score==null?'（未评分）':` · 匹配度 ${first.score} / 100`}`:states[row.state]||'暂无可用推荐结论'}
</script>
<template>
 <section class="n-section"><h3>面试过程</h3><p v-if="!interviews.length" class="n-muted">{{record.interviewRecords?'暂无面试记录。':'面试资料尚未加载，请刷新详情。'}}</p><details v-for="item in interviews" :key="item.target" class="task-context-details"><summary>{{item.text}}<small>点击查看详情</small></summary><Record :value="{...item.record,score:item.record.score==null?null:Number(item.record.score)/10}" :labels="evaluationLabels"/></details></section>
 <section class="n-section"><h3>初筛结论</h3><p v-if="!record.ai" class="n-muted">初筛资料尚未加载，请刷新详情。</p><template v-else><details v-for="item in screens" :key="item.target" class="task-context-details"><summary>{{item.text}}<small>点击查看详情</small></summary><Record :value="screening(item.target)"/><p v-if="!latest&&!item.target.startsWith('screen-review-')" class="n-muted">尚未发起智能体初筛。</p></details></template></section>
 <section class="n-section"><h3>推荐职位情况</h3><p class="n-muted">当前面试职位：{{record.job?.title||'未记录'}}</p><p v-if="!recommendations.length" class="n-muted">{{record.ai?'暂无职位推荐记录。':'推荐资料尚未加载，请刷新详情。'}}</p><details v-for="(item,index) in recommendations" :key="item.id" class="task-context-details"><summary>{{item.origin==='offline'?'收录时职位推荐':index===0?'最近一次职位推荐':'历史职位推荐'}} · {{recommendation(item)}}<small>点击查看详情</small></summary><Record :value="item.state==='succeeded'?item.report:{state:item.state,errorMessage:item.errorMessage||item.report?.message}"/></details></section>
</template>
<style scoped>
.task-context-details{padding:12px 0;border-top:1px solid var(--van-border-color);font-size:14px;line-height:1.8;overflow-wrap:anywhere}.task-context-details summary{cursor:pointer}.task-context-details summary small{display:block;color:var(--van-primary-color)}.task-context-details[open]>summary small{display:none}
</style>
