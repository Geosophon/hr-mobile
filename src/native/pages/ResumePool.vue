<script setup lang="ts">
import ResumeShare from '../features/ResumeShare.vue'
import {computed,onActivated,onMounted,ref} from 'vue'
import {Constant,resolveDataset,dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import {ElMessage} from '../ui/feedback'
import List from '../ui/List.vue'
import Dialog from '../ui/Dialog.vue'
import Action from '../ui/Action.vue'
import Resume from '../features/Resume.vue'
const service=useDataService('resumePool'),data=ref<any>({}),condition=ref<any>({}),page=ref({page:1,pageSize:20}),busy=ref(false),acting=ref(false),error=ref(''),record=ref<any>(),detailOpen=ref(false)
let request=0,detailRequest=0
const ops=computed(()=>({...data.value.buttonConfig,filter:(button:any,row:any)=>button.buttonId==='detail'||(row.interested?button.buttonId==='withdraw':row.canExpress===true&&button.buttonId==='express')}))
function payload(result:any,key:string):any{const value:any=dataset(result,key);return value?.data??value}
function display(row:any,column:any){if(column.field==='interested')return row.interested?'有意愿面试':'未表达';if(column.field==='screenedAt')return row.screenedAt?new Date(row.screenedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'—';return row[column.field]||'—'}
async function load(reset=false){if(reset)page.value.page=1;const token=++request;busy.value=true;error.value='';try{const response=await service.button('search').query({'interviewInterest.list':{...condition.value,...page.value,requireConfig:Constant.RequireAllConfig}});if(token===request)data.value=resolveDataset(response,'interviewInterest.list')}catch(cause){if(token===request)error.value=cause instanceof Error?cause.message:'简历读取失败'}finally{if(token===request)busy.value=false}}
async function detail(row:any){const token=++detailRequest;record.value=undefined;detailOpen.value=true;try{const value=payload(await service.button('detail').query({'interviewInterest.detail':{id:row.id}}),'interviewInterest.detail');if(token===detailRequest&&detailOpen.value)record.value=value}catch(cause){ElMessage.error(cause instanceof Error?cause.message:'简历已不可查看');if(token===detailRequest)detailOpen.value=false}}
async function change(row:any){if(acting.value)return;acting.value=true;try{const current=record.value?.id===row.id?record.value:payload(await service.button('detail').query({'interviewInterest.detail':{id:row.id}}),'interviewInterest.detail');if(!current.interested&&current.canExpress!==true)throw Error('当前阶段暂停新增面试意愿，请刷新查看');const button=current.interested?'withdraw':'express';const next=payload(await service.button(button).exec({['interviewInterest.'+button]:{id:current.id,screeningEventId:current.screeningEventId}}),'interviewInterest.'+button);if(record.value?.id===current.id)record.value={...record.value,...next};ElMessage.success(next.interested?'已表达面试意愿':'已取消面试意愿');await load()}catch(cause){ElMessage.error(cause instanceof Error?cause.message:'操作失败，请刷新后重试');record.value=undefined;detailOpen.value=false;void load()}finally{acting.value=false}}
function action(button:any,row:any){if(button.buttonId==='detail')void detail(row);else void change(row)}
async function more(){page.value.page++;await load();if(error.value)page.value.page--}
let activated=false
onMounted(()=>{void load()});onActivated(()=>{if(activated)void load();activated=true})
</script>
<template><List title-field="candidateName" menu-id="resumePool" v-model:condition="condition" :rows="data.datas" :columns="data.columns" :filters="data.conditionFormConfig" :page="page" :pagination="data.pageInfo" :ops="ops" :format="display" :loading="busy" :busy="acting" :error="error" description="查看HR初筛复核通过的简历，表达面试意愿，由HR统一安排。" @search="load(true)" @reset="condition={};load(true)" @refresh="load(true)" @more="more" @action="action"><Dialog v-model="detailOpen" title="初筛通过简历"><template v-if="record"><ResumeShare menu="resumePool" :source-id="String(record.id)"/><section class="n-section"><h3>{{record.snapshot.profile?.name}} · {{record.snapshot.job?.title}}</h3><p>{{record.stageLabel}}</p><p v-if="!record.canExpress">当前阶段暂停新增面试意愿</p><Action v-if="record.interested||record.canExpress" :button="{buttonId:record.interested?'withdraw':'express'}" :busy="acting" @action="change(record)"/></section><Resume :key="String(record.id)" :record="record.snapshot" menu="resumePool" :task="{kind:'resumePool',id:String(record.id)}"/></template></Dialog></List></template>
