<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useMobilePopup } from './popup'
const props=defineProps<{modelValue?:any;options?:any[];label?:string;placeholder?:string;multiple?:boolean;max?:number;disabled?:boolean;clearable?:boolean;remoteMethod?:(keyword:string)=>void;loading?:boolean}>()
const emit=defineEmits<{'update:modelValue':[value:any];change:[value:any];select:[value:any]}>()
const open=ref(false),query=ref(''),draft=ref<any[]>([]),picker=ref<any[]>([])
useMobilePopup(open)
const same=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b)
const options=computed(()=>(props.options||[]).flatMap(option=>option.options||[option]).map((option,index)=>({...option,value:option.value??option.id,label:String(option.label??option.name??option.title??option.value??''),index})))
const filtered=computed(()=>props.remoteMethod?options.value:options.value.filter(option=>!query.value||option.label.toLowerCase().includes(query.value.toLowerCase())))
const remembered=ref<any[]>([])
watch(options,rows=>{if(props.remoteMethod)remembered.value=[...new Map([...remembered.value,...rows].map(option=>[JSON.stringify(option.value),option])).values()]},{immediate:true})
const allOptions=computed(()=>props.remoteMethod?remembered.value:options.value)
const text=computed(()=>allOptions.value.filter(option=>(props.multiple&&Array.isArray(props.modelValue)?props.modelValue:[props.modelValue]).some(value=>same(value,option.value))).map(option=>option.label).join('、'))
watch(open,value=>{if(value){query.value='';draft.value=props.multiple&&Array.isArray(props.modelValue)?[...props.modelValue]:[];picker.value=[options.value.find(option=>same(option.value,props.modelValue))?.index??options.value[0]?.index]}})
watch(query,value=>props.remoteMethod?.(value))
function choose(value:any){emit('update:modelValue',value);emit('change',value);emit('select',allOptions.value.filter(option=>(props.multiple?value:[value]).some((item:any)=>same(item,option.value))));open.value=false}
function optionDisabled(option:any){return !!option.disabled||!!(props.multiple&&props.max&&draft.value.length>=props.max&&!draft.value.some(value=>same(value,option.value)))}
function toggle(option:any){if(optionDisabled(option))return;draft.value=draft.value.some(value=>same(value,option.value))?draft.value.filter(value=>!same(value,option.value)):[...draft.value,option.value]}
</script>
<template>
 <van-cell :title="label" :value="text||placeholder||'请选择'" is-link :clickable="!disabled" :class="{'n-selector-disabled':disabled}" :aria-label="label||placeholder||'请选择'" :aria-expanded="open" @click="!disabled&&(open=true)" />
 <van-popup v-model:show="open" position="bottom" round teleport="body" safe-area-inset-bottom class="n-selector">
  <van-nav-bar :title="label||'请选择'" :right-text="clearable?'清空':''" @click-right="clearable&&choose(multiple?[]:undefined)" />
  <van-search v-if="remoteMethod||options.length>6" v-model="query" placeholder="搜索选项" />
  <van-loading v-if="loading" class="n-selector-loading" size="20">搜索中</van-loading>
  <template v-if="multiple"><div class="n-selector-options"><van-cell v-for="option in filtered" :key="option.index" :title="option.label" :clickable="!optionDisabled(option)" :class="{'n-selector-option-disabled':optionDisabled(option)}" @click="toggle(option)"><template #right-icon><van-checkbox :model-value="draft.some(value=>same(value,option.value))" :disabled="optionDisabled(option)" @click.stop="toggle(option)" /></template></van-cell></div><slot name="options-footer"/><footer class="n-dialog-actions"><van-button @click="open=false">取消</van-button><van-button type="primary" @click="choose(draft)">确定</van-button></footer></template>
  <div v-else-if="remoteMethod" class="n-selector-options"><van-cell v-for="option in filtered" :key="option.index" :title="option.label" :clickable="!optionDisabled(option)" :class="{'n-selector-option-disabled':optionDisabled(option)}" @click="!optionDisabled(option)&&choose(option.value)"><template #right-icon><van-icon v-if="same(modelValue,option.value)" name="success" /></template></van-cell></div>
  <van-picker v-else v-model="picker" :columns="filtered.map(option=>({text:option.label,value:option.index,disabled:option.disabled}))" @cancel="open=false" @confirm="({selectedValues})=>{const option=options.find(item=>item.index===selectedValues[0]);if(option)choose(option.value)}" />
  <van-empty v-if="!loading&&!filtered.length" description="暂无选项" />
 </van-popup>
</template>

<style scoped>
.n-selector-loading{display:flex;justify-content:center;padding:12px}.n-selector-option-disabled{color:var(--van-text-color-3)}
</style>
