<script setup lang="ts">
import {interviewTime} from '@native/domain/interviewTime'
import {computed,ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import Resume from '../features/Resume.vue'
import EvaluationCopyReport from '../features/EvaluationCopyReport.vue'
const route=useRoute(),service=useDataService('evaluationCopyView'),record=ref<any>(),busy=ref(false),error=ref('')
const evaluation=computed(()=>({...record.value?.evaluation,score:record.value?.evaluation?.score==null?null:Number(record.value.evaluation.score)/10}))
let request=0
async function load(){const token=++request;record.value=undefined;error.value='';busy.value=true;try{const result:any=dataset(await service.button('detail').query({'evaluationCopy.detail':{id:String(route.params.copyId)}}),'evaluationCopy.detail');if(token===request)record.value=result?.data??result}catch(cause){if(token===request)error.value=cause instanceof Error?cause.message:'抄送资料读取失败'}finally{if(token===request)busy.value=false}}
function stamp(value:unknown){return value?new Date(String(value)).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'—'}
watch(()=>route.params.copyId,load,{immediate:true})
</script>
<template><main class="n-page"><section class="n-section"><h2>面试评价抄送</h2><van-loading v-if="busy"/><p v-if="error" role="alert">{{error}}</p><van-button v-if="error" @click="load">重新加载</van-button><template v-if="record"><h3>{{record.snapshot.profile?.name}} · {{record.snapshot.job?.title}}</h3><p>第 {{record.roundNo}} 轮 · {{interviewTime(record.startAt)}} — {{interviewTime(record.endAt)}}</p><p>评价人：{{record.evaluation.evaluationDetails?.evaluatorName||record.evaluation.evaluatorName}} · {{stamp(record.evaluation.submittedAt)}}</p><EvaluationCopyReport :model-value="evaluation"/><Resume :key="record.id" :record="record.snapshot" menu="evaluationCopyView" :task="{kind:'evaluationCopy',id:String(record.id)}"/></template></section></main></template>
