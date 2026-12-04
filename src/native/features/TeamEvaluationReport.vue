<script setup lang="ts">
import {computed} from 'vue'
import {evaluationFactors} from '../logic/views/recruitment/evaluationTemplate'
const props=defineProps<{evaluation:Record<string,unknown>}>()
const details=computed<Record<string,unknown>>(()=>{const value=props.evaluation.evaluationDetails;if(typeof value==='string'){try{return JSON.parse(value)}catch{return {}}}return value&&typeof value==='object'?value as Record<string,unknown>:{}})
</script>
<template><div class="team-report"><p v-if="details.jobResponsibilities"><strong>岗位实际职责</strong><br/>{{details.jobResponsibilities}}</p><p v-for="factor in evaluationFactors" :key="factor.key"><strong>{{factor.label}}</strong><br/>{{details[factor.key]||'未填写'}}</p><p><strong>综合评语</strong><br/>{{evaluation.content||'未填写'}}</p><p v-if="details.suggestedLevel">建议职级：{{details.suggestedLevel}}</p><p v-if="details.suggestedSalary">建议薪资：{{details.suggestedSalary}}</p></div></template>
<style scoped>.team-report p{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.8}.team-report strong{color:#334155}</style>
