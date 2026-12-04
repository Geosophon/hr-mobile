<script setup lang="ts">
import {ref,watch} from 'vue'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
const props=defineProps<{appointment:any;modelValue:string[];disabled?:boolean}>(),emit=defineEmits<{'update:modelValue':[value:string[]]}>()
const service=useDataService('appointmentList'),options=ref<any[]>([]),keyword=ref(''),error=ref(''),busy=ref(false),open=ref(false)
let sequence=0
async function load(){const token=++sequence;busy.value=true;error.value='';try{const r:any=dataset(await service.button('detail').query({'meetingArrangement.recipients':{id:props.appointment.id,keyword:keyword.value,pageSize:50,selectedIds:props.modelValue}}),'meetingArrangement.recipients');if(token===sequence)options.value=r?.data??r??[]}catch(e){if(token===sequence)error.value=e instanceof Error?e.message:'人员读取失败'}finally{if(token===sequence)busy.value=false}}
watch(()=>props.appointment.id,()=>{keyword.value='';load()},{immediate:true})
</script>
<template><section class="meeting-copy-inline"><h3>抄送人（选填）</h3><p>发送后自动为安排 HR 保留日程，提前15分钟提醒；已有面试官或抄送日程时不重复创建。</p><p>抄送人收到通知及日程，标题追加“-抄送”，仅可查看本次安排。</p><van-button block :disabled="disabled" @click="open=true">选择抄送人（已选{{modelValue.length}}人）</van-button><van-popup v-model:show="open" position="bottom" round :style="{maxHeight:'80vh',overflowY:'auto'}"><section class="n-section"><h3>选择抄送人</h3><van-search v-model="keyword" placeholder="搜索员工" @search="load" @clear="load"/><van-loading v-if="busy"/><p v-if="error" role="alert">{{error}}</p><van-checkbox-group :model-value="modelValue" :max="50" @update:model-value="emit('update:modelValue',$event.map(String))"><van-cell v-for="person in options" :key="String(person.value)"><van-checkbox :name="String(person.value)">{{person.label}}</van-checkbox></van-cell></van-checkbox-group><van-button block type="primary" @click="open=false">完成（已选{{modelValue.length}}人）</van-button><van-button block @click="emit('update:modelValue',[])">清空</van-button></section></van-popup></section></template>

<style scoped>.meeting-copy-inline{margin:16px 0}</style>
