<script setup lang="ts">
import {computed} from 'vue'
import {evaluationFactors,evaluationRecommendations,evaluationSalaryText,parseEvaluationDetails} from '../logic/views/recruitment/evaluationTemplate'
const props=defineProps<{modelValue:any}>()
const details=computed(()=>parseEvaluationDetails(props.modelValue.evaluationDetails))
const conclusion=computed(()=>evaluationRecommendations.find(item=>item.value===props.modelValue.recommendation)?.label||({pass:'通过',hold:'历史建议：待议',review:'历史建议：复核'} as Record<string,string>)[props.modelValue.recommendation]||'未填写结论')
const identity=computed(()=>[
 {label:'应聘人',value:details.value.candidateName},{label:'应聘职位',value:details.value.jobTitle},
 {label:'性别',value:details.value.gender},{label:'年龄',value:details.value.age},{label:'工作年限',value:details.value.workYears},
].filter(item=>present(item.value)))
const factors=computed(()=>evaluationFactors.filter(item=>present(details.value[item.key])))
const salary=computed(()=>evaluationSalaryText(details.value))
function present(value:unknown){return value!=null&&String(value).trim()!==''}
</script>
<template><article class="copy-report" aria-label="面试评价报告"><header><div><p class="n-muted">面试评价</p><h3>{{conclusion}}</h3></div><p v-if="modelValue.score!=null"><strong>{{Number(modelValue.score).toFixed(1)}}</strong> / 10分</p><p v-else class="n-muted">未评分</p></header><dl class="copy-identity"><div v-for="item in identity" :key="item.label"><dt>{{item.label}}</dt><dd>{{item.value}}</dd></div></dl><section><h4>综合评语</h4><p>{{modelValue.content||'未记录综合评语'}}</p></section><section v-if="factors.length"><h4>能力与岗位匹配</h4><div v-for="factor in factors" :key="factor.key"><h5>{{factor.label}}</h5><p>{{details[factor.key]}}</p></div></section><section v-if="present(details.jobResponsibilities)"><h4>入职后岗位职责</h4><p>{{details.jobResponsibilities}}</p></section><dl class="copy-identity"><div v-if="present(details.suggestedLevel)"><dt>建议职级</dt><dd>{{details.suggestedLevel}}</dd></div><div v-if="salary"><dt>建议薪资</dt><dd>{{salary}}</dd></div><div v-if="present(details.evaluatorTitle)"><dt>评价人职务</dt><dd>{{details.evaluatorTitle}}</dd></div></dl></article></template>
<style scoped>.copy-report{color:var(--van-text-color);line-height:1.75;overflow-wrap:anywhere}.copy-report header{display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:1px solid var(--van-border-color);padding:12px 0}.copy-report header h3,.copy-report header p{margin:0}.copy-report header strong{font-size:26px}.copy-report h4{font-size:15px;margin:0 0 10px}.copy-report h5{font-size:14px;margin:14px 0 4px}.copy-report section{padding:16px 0;border-bottom:1px solid var(--van-border-color)}.copy-report section p{margin:0;white-space:pre-wrap}.copy-identity{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:16px 0}.copy-identity dt{font-size:12px;color:var(--van-text-color-2)}.copy-identity dd{margin:4px 0 0;font-size:14px}</style>
