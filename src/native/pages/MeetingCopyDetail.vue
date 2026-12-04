<script setup lang="ts">
import {interviewTime} from '@native/domain/interviewTime'
import {ref,watch} from 'vue'
import {useRoute} from 'vue-router'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
const route=useRoute(),service=useDataService('meetingCopyView'),record=ref<any>(),error=ref(''),busy=ref(false)
let seq=0
async function load(){const token=++seq;busy.value=true;record.value=undefined;error.value='';try{const r:any=dataset(await service.button('detail').query({'meetingArrangement.copyDetail':{sendId:String(route.params.sendId)}}),'meetingArrangement.copyDetail');if(token===seq)record.value=r?.data??r}catch(e){if(token===seq)error.value=e instanceof Error?e.message:'抄送安排读取失败'}finally{if(token===seq)busy.value=false}}
function time(v:unknown){return v?new Date(String(v)).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'—'}
watch(()=>route.params.sendId,load,{immediate:true})
</script>
<template><main class="n-page"><section class="n-section"><h2>会议安排-抄送</h2><van-loading v-if="busy"/><p v-if="error" role="alert">{{error}}</p><van-button v-if="error" @click="load">重新加载</van-button><template v-if="record"><van-notice-bar v-if="!record.active" text="此安排已变更或失效，请以最新安排为准" wrapable/><h3>{{record.jobTitle}} · {{record.candidateName}}</h3><p>第{{record.roundNo}}轮 · {{interviewTime(record.startAt)}} — {{interviewTime(record.endAt)}}</p><p>面试方式：{{record.meetingMode==='offline'?'线下':'线上'}}</p><p v-if="record.meetingAddress" style="white-space:pre-wrap;overflow-wrap:anywhere">{{record.meetingAddress}}</p><a v-if="record.active&&record.meetingUrl" :href="record.meetingUrl" target="_blank" rel="noopener noreferrer">查看会议入口</a></template></section></main></template>
