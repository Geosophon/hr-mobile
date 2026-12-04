<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import Selector from '../ui/Selector.vue'
const props=defineProps<{menu:string;evaluationId?:string;submitted?:boolean;modelValue?:string[];disabled?:boolean}>()
const emit=defineEmits<{'update:modelValue':[value:string[]]}>()
const service=useDataService(props.menu),options=ref<any[]>([]),sent=ref<any[]>([]),error=ref(''),busy=ref(false),pending=ref<string[]>([])
const selected=computed({get:()=>props.submitted?pending.value:props.modelValue||[],set:(value:string[])=>{if(props.submitted)pending.value=value;else emit('update:modelValue',value)}})
const labels:Record<string,string>={pending:'待发送',running:'发送中',accepted:'企微已受理',delivered:'已送达',failed:'发送失败',blocked:'待处理',unknown:'发送结果待核查',cancelled:'已取消'}
function value(result:any,key:string){const row:any=dataset(result,key);return row?.data??row}
let request=0
async function load(){const token=++request;busy.value=true;error.value='';try{const results=await Promise.all([service.button('detail').query({'evaluationCopy.recipients':{}}),props.submitted&&props.evaluationId?service.button('detail').query({'evaluationCopy.sent':{evaluationId:props.evaluationId}}):Promise.resolve(undefined)]);if(token!==request)return;sent.value=results[1]?value(results[1],'evaluationCopy.sent'):[];options.value=value(results[0],'evaluationCopy.recipients').filter((item:any)=>!sent.value.some(row=>String(row.recipientId)===String(item.value))).map((item:any)=>({...item,value:String(item.value)}))}catch(cause){if(token===request)error.value=cause instanceof Error?cause.message:'抄送信息读取失败'}finally{if(token===request)busy.value=false}}
async function append(){if(!props.evaluationId||!pending.value.length||busy.value)return;busy.value=true;error.value='';try{await service.button('submit').exec({'evaluationCopy.append':{evaluationId:props.evaluationId,ccEmployeeIds:pending.value}});pending.value=[];await load()}catch(cause){error.value=cause instanceof Error?cause.message:'追加抄送失败'}finally{busy.value=false}}
watch(()=>[props.evaluationId,props.submitted],()=>{pending.value=[];sent.value=[];load()},{immediate:true})
</script>
<template><section class="n-section"><h3>{{submitted?'评价抄送':'抄送人（选填）'}}</h3><p v-if="error" role="alert">{{error}}</p><van-button v-if="error" size="small" @click="load">重新加载</van-button><p v-if="!submitted" class="n-muted">正式提交后发送企微通知，接收人可只读查看简历及本次评价。</p><Selector v-model="selected" label="抄送人" :options="options" multiple :max="50" clearable :disabled="disabled||busy||!!error"/><p v-if="!busy&&!error&&!options.length" class="n-muted">{{sent.length?'暂无更多可选人员。':'当前租户 HR 应用内暂无可选的有效员工。'}}</p><van-button v-if="submitted" type="primary" size="small" :loading="busy" :disabled="disabled||!!error||!pending.length" @click="append">追加抄送并通知</van-button><p v-for="row in sent" :key="String(row.id)">{{row.recipientName}} · {{labels[row.notificationState]||'状态待核查'}}{{row.readAt?' · 已查看':''}}<span v-if="row.errorMessage"> · {{row.errorMessage}}</span></p></section></template>
