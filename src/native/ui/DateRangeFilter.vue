<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {dateInputType,dateInputValue,dateModelValue} from '../../date-policy'
import {useMobilePopup} from './popup'
const props=defineProps<{modelValue?:any;label:string;name?:string;type:string;valueFormat?:string;disabled?:boolean;rules?:any[]}>()
const emit=defineEmits(['update:modelValue','change'])
const open=ref(false),draft=ref(['','']),error=ref('')
useMobilePopup(open)
const summary=computed(()=>[0,1].map(i=>{const value=dateInputValue(props.modelValue?.[i],props.type);return value?(props.type.includes('datetime')?value.slice(5).replace('T',' '):value):(i?'结束时间':'开始时间')}).join(' 至 '))
watch(open,value=>{if(value){draft.value=[0,1].map(i=>dateInputValue(props.modelValue?.[i],props.type));error.value=''}})
function commit(clear=false){
 if(!clear&&draft.value.some(Boolean)&&draft.value.some(value=>!value)){error.value='请选择开始和结束时间';return}
 if(!clear&&draft.value[0]>draft.value[1]){error.value='结束时间不能早于开始时间';return}
 const value=clear||!draft.value.some(Boolean)?[]:draft.value.map(value=>dateModelValue(value,props.valueFormat))
 emit('update:modelValue',value);emit('change',value);open.value=false
}
</script>
<template>
 <van-field class="n-field-wide n-date-range-filter" :label="label" :name="name" :model-value="summary" :rules="rules" readonly is-link :disabled="disabled" :aria-label="label" @click="!disabled&&(open=true)"/>
 <van-popup v-model:show="open" position="bottom" round teleport="body" class="n-selector" safe-area-inset-bottom role="dialog" :aria-label="label">
  <van-nav-bar :title="label" right-text="取消" @click-right="open=false"/>
  <van-field v-for="index in [0,1]" :key="index" v-model="draft[index]" :label="index?'结束时间':'开始时间'" :type="dateInputType(type) as any" @update:model-value="error=''"/>
  <p v-if="error" class="n-range-error" role="alert">{{error}}</p>
  <footer class="n-dialog-actions"><van-button @click="commit(true)">清空</van-button><van-button type="primary" @click="commit()">确定</van-button></footer>
 </van-popup>
</template>
