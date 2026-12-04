<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import Selector from './Selector.vue'
import DateRangeFilter from './DateRangeFilter.vue'
import { useDataService } from '../services/client'
import { dateInputType, dateInputValue, dateModelValue } from '../../date-policy'
import Cascader from './Cascader.vue'
import {cascadeOptions,cascadePaths} from './cascade-options'
const props=defineProps<{modelValue?:any;field:any;readonly?:boolean;rules?:any[];inline?:boolean}>()
const emit=defineEmits<{'update:modelValue':[value:any];change:[value:any];blur:[event:any];select:[value:any]}>()
const fetched=ref<any[]>([]),service=useDataService(),pickerOpen=ref(false)
const attrs=computed(()=>props.field.attrs||{}),kind=computed(()=>String(props.field.type||'ZZInput'))
const label=computed(()=>String(attrs.value.label||props.field.label||props.field.model||''))
const disabled=computed(()=>!!props.readonly||!!attrs.value.disabled)
const options=computed(()=>{
 const raw=props.field.options?.length?props.field.options:fetched.value
 return (raw||[]).flatMap((item:any)=>item.options||[item]).map((item:any)=>({...item,_record:item,value:item[props.field.valueField||'value']??item.id,label:String(item[props.field.labelField||'label']??item.name??item.title??item.value??'')}))
})
let request=0
watch(()=>[props.field.datasetId,props.field.fetchType,JSON.stringify(props.field.condition)],async()=>{const sequence=++request;if(!props.field.datasetId||props.field.options?.length||props.field.fetchType===1)return;try{const rows=await service.queryDatasetRow({[props.field.datasetId]:{page:1,pageSize:1000,...props.field.condition}},props.field.datasetId);if(sequence===request)fetched.value=Array.isArray(rows)?rows:[]}catch{}},{immediate:true})
function update(value:any){emit('update:modelValue',value);emit('change',value)}
const treeFields=computed(()=>({value:props.field.valueField||attrs.value.props?.value||'value',label:props.field.labelField||attrs.value.props?.label||'label',children:attrs.value.props?.children||'children',disabled:attrs.value.props?.disabled||'disabled'}))
const hierarchical=computed(()=>/Tree|Cascader/.test(kind.value)||['parentId','parentMenuId','organizationId','categoryId','categoryIds'].includes(props.field.model)||(options.value||[]).some((row:any)=>row.children?.length||row.parentId!=null||row.parentMenuId!=null))
const emitPath=computed(()=>kind.value.includes('Cascader')&&attrs.value.props?.emitPath!==false)
const openSelect=computed(()=>kind.value==='ZZOpenSelect')
const valueKey=computed(()=>props.field.valueField||'value')
const selectedValue=computed(()=>openSelect.value?(multiple.value?(Array.isArray(props.modelValue)?props.modelValue:[]).map(item=>typeof item==='object'?item[valueKey.value]??item.id:item):props.modelValue&&typeof props.modelValue==='object'?props.modelValue[valueKey.value]??props.modelValue.id:props.modelValue):props.modelValue)
function choose(value:any){if(!openSelect.value){update(value);return}const available=hierarchical.value?cascadePaths(cascadeOptions(options.value,treeFields.value)).map(path=>path.at(-1)!.record):options.value;const selected=available.filter(option=>(multiple.value?value:[value]).some((item:any)=>JSON.stringify(item)===JSON.stringify(option.value)));const records=selected.map(option=>option._record||option);const model=multiple.value?records:records[0];update(model);emit('select',{model,row:records[0],rows:records})}
const select=computed(()=>kind.value!=='ZZIconSelect'&&/Select|Radio|Checkbox|Cascader/.test(kind.value))
const multiple=computed(()=>kind.value==='ZZCheckbox'||!!attrs.value.multiple||!!attrs.value.props?.multiple||!!props.field.multiple)
const dateType=computed(()=>String(attrs.value.type||'date'))
function range(index:number,value:string){const values=Array.isArray(props.modelValue)?[...props.modelValue]:['',''];values[index]=dateModelValue(value,attrs.value['value-format']||attrs.value.valueFormat);update(values)}
const iconOptions=[{value:'Search',label:'搜索'},{value:'Plus',label:'新增'},{value:'Edit',label:'编辑'},{value:'Delete',label:'删除'},{value:'View',label:'查看'},{value:'Message',label:'消息'},{value:'Document',label:'文档'},{value:'Calendar',label:'日历'},{value:'User',label:'用户'},{value:'Setting',label:'设置'},{value:'Refresh',label:'刷新'},{value:'Back',label:'返回'}]
</script>
<template>
 <van-field v-if="select" :label="label" :name="field.model" :rules="rules" class="n-field-selector"><template #input><component :is="hierarchical?Cascader:Selector" :fields="treeFields" :emit-path="emitPath" :allow-parent="!kind.includes('Cascader')||!!attrs.props?.checkStrictly" :model-value="selectedValue" :options="options" :multiple="multiple" :label="label" :placeholder="attrs.placeholder||'请选择'" :disabled="disabled" :clearable="attrs.clearable!==false" @update:model-value="choose" /></template></van-field>
 <van-field v-else-if="kind==='ZZSwitch'" :label="label" :name="field.model" :rules="rules"><template #input><van-switch :model-value="modelValue??attrs['inactive-value']??attrs.inactiveValue??0" :active-value="attrs['active-value']??attrs.activeValue??1" :inactive-value="attrs['inactive-value']??attrs.inactiveValue??0" :disabled="disabled" size="21" @update:model-value="update" /></template></van-field>
 <van-field v-else-if="/Number/.test(kind)" :label="label" :name="field.model" :rules="rules" :model-value="modelValue??''" type="number" :clearable="inline||!!attrs.clearable" :readonly="disabled" @update:model-value="update($event===''?undefined:Number($event))" @blur="emit('blur',$event)" />
 <DateRangeFilter v-else-if="inline&&kind==='ZZDatePicker'&&/range/.test(dateType)" :model-value="modelValue" :label="label" :name="field.model" :type="dateType" :value-format="attrs['value-format']||attrs.valueFormat" :disabled="disabled" :rules="rules" @update:model-value="update"/>
 <van-field v-else-if="kind==='ZZDatePicker'&&/range/.test(dateType)" :label="label" :name="field.model" :rules="rules"><template #input><div class="n-date-range"><van-field v-for="index in [0,1]" :key="index" :model-value="dateInputValue(modelValue?.[index],dateType)" :type="dateInputType(dateType) as any" :aria-label="label+(index?'结束':'开始')" :disabled="disabled" @update:model-value="range(index,$event)" /></div></template></van-field>
 <van-field v-else-if="kind==='ZZDatePicker'" :label="label" :name="field.model" :model-value="dateInputValue(modelValue,dateType)" :type="dateInputType(dateType) as any" :rules="rules" :disabled="disabled" @update:model-value="update(dateModelValue($event,attrs['value-format']||attrs.valueFormat))" />
 <van-field v-else-if="kind==='ZZIconSelect'" :label="label" :name="field.model" :model-value="modelValue" :readonly="disabled" :rules="rules" placeholder="输入图标名称" @update:model-value="update"><template #button><van-button v-if="!readonly" size="small" @click="pickerOpen=true">选择</van-button></template></van-field>
 <van-field v-else-if="kind==='ZZColor'" :label="label" :name="field.model" :model-value="modelValue" :readonly="disabled" placeholder="#RRGGBB" @update:model-value="update"><template #button><input v-if="!disabled" type="color" :aria-label="label" :value="modelValue||'#2563eb'" @input="update(($event.target as HTMLInputElement).value)"></template></van-field>
 <van-field v-else :label="label" :name="field.model" :model-value="modelValue==null?'':typeof modelValue==='object'?JSON.stringify(modelValue):String(modelValue)" :type="(/Markdown|CodeMirror/.test(kind)||attrs.type==='textarea')?'textarea':attrs.type==='password'?'password':attrs.type==='number'?'number':'text'" :rules="rules" :readonly="disabled" :clearable="!!attrs.clearable&&!disabled" :placeholder="attrs.placeholder" :maxlength="attrs.maxlength" :rows="attrs.rows||(/Markdown|CodeMirror/.test(kind)?6:3)" :autosize="attrs.type==='textarea'||/Markdown|CodeMirror/.test(kind)" @update:model-value="update" @blur="emit('blur',$event)" />
 <van-popup v-model:show="pickerOpen" round position="bottom" teleport="body"><van-nav-bar title="选择图标" right-text="取消" @click-right="pickerOpen=false"/><van-grid :column-num="3"><van-grid-item v-for="option in iconOptions" :key="option.value" :text="option.label" @click="update(option.value);pickerOpen=false" /></van-grid></van-popup>
</template>
