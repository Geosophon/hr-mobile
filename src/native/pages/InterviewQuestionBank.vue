<script setup lang="ts">
import {computed,reactive} from 'vue'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import {FormConfig} from '../logic/framework'
import {useInterviewQuestionBank} from '../domain/interviewQuestionBank'
import {difficultyLabels,dimensionLabels,questionMinutes} from '../domain/interviewQuestions'
import List from '../ui/List.vue'
import Dialog from '../ui/Dialog.vue'
import Action from '../ui/Action.vue'
const service=useDataService('interviewQuestionBank')
const vm=reactive(useInterviewQuestionBank(async(action,input)=>{const key='interviewQuestionBank.'+action;const res=await service.button(action==='detail'?'detail':'search').query({[key]:input});const data:any=dataset(res,key);return data?.data??data}))
const filters=computed(()=>FormConfig.fromRows([{formItems:[{id:'keyword',model:'keyword',type:'ZZInput',span:24,attrs:{label:'关键词',placeholder:'题干或参考答案'}},{id:'jobId',model:'jobId',type:'ZZSelect',span:24,attrs:{label:'所属职位',clearable:true},options:vm.jobs},{id:'difficulty',model:'difficulty',type:'ZZSelect',span:24,attrs:{label:'难度',clearable:true},options:Object.entries(difficultyLabels).map(([value,label])=>({value,label}))},{id:'dimension',model:'dimension',type:'ZZSelect',span:24,attrs:{label:'能力维度',clearable:true},options:Object.entries(dimensionLabels).map(([value,label])=>({value,label}))}]}]))
const columns=[{field:'text',title:'题干',visible:true},{field:'jobTitle',title:'所属职位',visible:true},{field:'difficulty',title:'难度',visible:true},{field:'dimension',title:'能力维度',visible:true},{field:'minutes',title:'建议用时（分钟）',visible:true},{field:'founderName',title:'收录人',visible:true},{field:'foundTime',title:'收录时间',visible:true}]
function stamp(raw:unknown){return raw?new Date(String(raw)).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'—'}
function display(q:any,column:any){return column.field==='minutes'?questionMinutes(q.seconds):column.field==='jobTitle'?q.job?.title:column.field==='difficulty'?difficultyLabels[q.difficulty]:column.field==='dimension'?dimensionLabels[q.dimension]:column.field==='foundTime'?stamp(q.foundTime):q[column.field]}
</script>
<template><List menu-id="interviewQuestionBank" title-field="text" v-model:condition="vm.condition" :rows="vm.rows" :columns="columns" :filters="filters" :page="vm.page" :pagination="{count:vm.total,...vm.page}" :format="display" :loading="vm.busy" :error="vm.error||vm.jobError" description="本次面试确认的题目和参考答案自动收录，可按所属职位查询。" @search="vm.load(true)" @reset="vm.reset" @refresh="vm.load(true);vm.loadJobs()" @more="vm.more"><template #actions="{row}"><Action menu-id="interviewQuestionBank" :button="{buttonId:'detail',label:'查看详情'}" @action="vm.detail(row)"/></template><Dialog v-model="vm.detailOpen" title="面试题目详情" :busy="vm.detailBusy"><section v-if="vm.record" class="n-section"><p>所属职位：{{vm.record.job?.title}}</p><p>{{difficultyLabels[vm.record.difficulty]}} · {{dimensionLabels[vm.record.dimension]}} · 建议{{questionMinutes(vm.record.seconds)}}分钟</p><h3>题干</h3><p class="question-text">{{vm.record.text}}</p><h3>参考答案 / 评分要点</h3><p class="question-text">{{vm.record.reference}}</p><p>{{vm.record.founderName}} · {{stamp(vm.record.foundTime)}}</p></section></Dialog></List></template>
<style scoped>.question-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.9}</style>
