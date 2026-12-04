<script setup lang="ts">
import {computed,ref,watch} from 'vue'
import {cascadeOptions,cascadePaths,type CascadeNode} from './cascade-options'
import {useMobilePopup} from './popup'
const props=withDefaults(defineProps<{modelValue?:any;options?:any[];fields?:Record<string,any>;label?:string;placeholder?:string;multiple?:boolean;emitPath?:boolean;allowParent?:boolean;disabled?:boolean;clearable?:boolean;show?:boolean;trigger?:boolean;emptyLabel?:string}>(),{options:()=>[],fields:()=>({}),allowParent:true,clearable:true,trigger:true,show:undefined})
const emit=defineEmits(['update:modelValue','change','select','update:show'])
const local=ref(false),cursor=ref<string>(),draft=ref<any[]>([])
const open=computed({get:()=>props.show??local.value,set:value=>{local.value=value;emit('update:show',value)}})
useMobilePopup(open)
const tree=computed(()=>cascadeOptions(props.options,props.fields)),paths=computed(()=>cascadePaths(tree.value))
const equal=(a:any,b:any)=>JSON.stringify(a)===JSON.stringify(b)
const output=(path:CascadeNode[])=>props.emitPath?path.map(node=>node.rawValue):path.at(-1)?.rawValue
const pathFor=(value:any)=>paths.value.find(path=>equal(output(path),value))
const titleFor=(value:any)=>pathFor(value)?.map(node=>node.text).join(' / ')||String(Array.isArray(value)?value.join(' / '):value??'')
const values=computed(()=>props.multiple?(Array.isArray(props.modelValue)?props.modelValue:[]):props.modelValue==null||props.modelValue===''?[]:[props.modelValue])
const text=computed(()=>values.value.map(titleFor).join('；'))
const current=computed(()=>paths.value.find(path=>path.at(-1)?.value===cursor.value)),node=computed(()=>current.value?.at(-1))
watch(open,value=>{if(value){draft.value=[...values.value];cursor.value=pathFor(values.value[0])?.at(-1)?.value}})
function commit(value:any){emit('update:modelValue',value);emit('change',value);emit('select',props.multiple?(value||[]).map((v:any)=>pathFor(v)?.at(-1)?.record):pathFor(value)?.at(-1)?.record);open.value=false}
function choose(path:CascadeNode[]|undefined){const last=path?.at(-1);if(!path||!last||last.disabled||!last.selectable)return;const value=output(path);if(props.multiple)draft.value=draft.value.some(item=>equal(item,value))?draft.value.filter(item=>!equal(item,value)):[...draft.value,value];else commit(value)}
function clear(){if(props.multiple)draft.value=[];else commit(undefined)}
</script>
<template>
 <van-cell v-if="trigger" :title="label" :value="text||placeholder||'请选择'" is-link :clickable="!disabled" :class="{'n-selector-disabled':disabled}" :aria-label="label||placeholder||'多级选择'" :aria-expanded="open" @click="!disabled&&(open=true)"/>
 <van-popup v-model:show="open" position="bottom" round teleport="body" safe-area-inset-bottom class="n-cascader" role="dialog" :aria-label="label||'多级选择'">
  <van-cascader v-model="cursor" :title="label||'多级选择'" :options="tree" @close="open=false" @finish="choose($event.selectedOptions)"/>
  <van-empty v-if="!tree.length" description="暂无可选项"/>
  <div v-if="multiple&&draft.length" class="n-cascade-selected"><van-tag v-for="(value,index) in draft" :key="index" closeable type="primary" plain @close="draft=draft.filter((_,i)=>i!==index)">{{titleFor(value)}}</van-tag></div>
  <div v-if="allowParent&&node?.children?.length&&node.selectable&&!node.disabled" class="n-cascade-parent"><van-button class="n-link" @click="choose(current)">{{multiple?(draft.some(value=>equal(value,output(current!)))?'取消选择':'选择'):'选择'}}当前层级：{{node.text}}</van-button></div>
  <footer class="n-dialog-actions"><van-button v-if="clearable" @click="clear">{{emptyLabel||'清空选择'}}</van-button><van-button v-if="multiple" type="primary" @click="commit(draft)">确定（{{draft.length}}）</van-button><van-button v-else @click="open=false">取消</van-button></footer>
 </van-popup>
</template>
