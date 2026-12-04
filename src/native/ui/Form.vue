<script setup lang="ts">
import { computed, ref } from 'vue'
import type { FormInstance } from 'vant'
import Field from './Field.vue'
import { fieldRules } from './validation'
const props=withDefaults(defineProps<{modelValue?:any;config?:any;formConfig?:any;rules?:Record<string,any>;readonly?:boolean;isView?:boolean;disabled?:boolean;inline?:boolean;showActions?:boolean;externalFilterActions?:boolean;buttonLabel?:string;busy?:boolean}>(),{modelValue:()=>({}),showActions:true,buttonLabel:'保存'})
const emit=defineEmits<{'update:modelValue':[value:any];change:[value:any];submit:[value:any];reset:[];controlEvent:[value:any,event:string,field:any]}>()
const form=ref<FormInstance>(),expanded=ref(false)
const groups=computed(()=>{const schema=props.config||props.formConfig||[];return Array.isArray(schema)?schema:schema.configs||[]})
const fields=computed(()=>groups.value.flatMap((group:any)=>group.formItems||[]).filter((field:any)=>!field.isHidden&&!field.attrs?.isHidden))
const visible=computed(()=>props.inline&&!expanded.value?fields.value.slice(0,4):fields.value)
const hasMoreFilters=computed(()=>fields.value.length>4)
function toggleFilters(){expanded.value=!expanded.value}
function update(field:any,value:any){emit('update:modelValue',{...props.modelValue,[field.model]:value});emit('controlEvent',value,'change',field);if(!props.inline)emit('change',{...props.modelValue,[field.model]:value})}
function rulesFor(field:any){const source=props.rules?.[field.model]||field.rules||[];const rules=Array.isArray(source)?[...source]:[source];if(/Number/.test(field.type)&&(field.attrs?.min!=null||field.attrs?.max!=null))rules.push({type:'number',min:field.attrs.min,max:field.attrs.max,message:'请输入有效范围内的数值'});return fieldRules(rules,()=>props.modelValue[field.model],field.attrs?.label||field.model)}
async function validate(){await form.value?.validate();return true}
async function submit(){await validate();emit('submit',props.modelValue);return true}
function reset(){form.value?.resetValidation();emit('update:modelValue',{});emit('reset')}
defineExpose({hasMoreFilters,filtersExpanded:expanded,toggleFilters,validate,submit,reset,resetFields:reset,clearValidate:()=>form.value?.resetValidation(),validateField:(field:string)=>form.value?.validate(field)})
</script>
<template>
 <van-form ref="form" class="n-form" :class="{'n-filters':inline}" :readonly="readonly||isView||disabled" validate-trigger="onBlur" @submit="emit('submit',modelValue)">
  <div :class="inline?'n-filter-grid':'n-form-fields'"><template v-for="field in visible" :key="field.id||field.model"><slot :name="field.model" :field="field"><Field :field="field" :model-value="modelValue[field.model]" :inline="inline" :readonly="readonly||isView||disabled" :rules="rulesFor(field)" :class="{'n-field-wide':field.type==='ZZDatePicker'&&/range|datetime/.test(field.attrs?.type)||field.attrs?.type==='textarea'}" @update:model-value="update(field,$event)" @select="emit('controlEvent',$event,'select',field)" @blur="inline&&emit('change',modelValue)" @change="field.type!=='ZZInput'&&inline&&emit('change',modelValue)" /></slot></template>
  </div>
  <van-button v-if="inline&&hasMoreFilters&&!externalFilterActions" class="n-link n-more-filters" native-type="button" :aria-expanded="expanded" @click="toggleFilters">{{expanded?'收起筛选':'更多筛选'}}<van-icon :name="expanded?'arrow-up':'arrow-down'" /></van-button>
  <footer v-if="!inline&&showActions&&!readonly&&!isView" class="n-form-actions"><van-button native-type="submit" type="primary" block :loading="busy" :disabled="disabled">{{buttonLabel}}</van-button></footer>
 </van-form>
</template>
