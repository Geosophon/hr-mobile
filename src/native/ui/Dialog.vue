<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import ScrollTop from './ScrollTop.vue'
import { activateDialog, removeDialog, isTopDialog } from '../../dialog-stack'
const props=withDefaults(defineProps<{modelValue?:boolean;title?:string;busy?:boolean;destroyOnClose?:boolean}>(),{destroyOnClose:true})
const emit=defineEmits<{'update:modelValue':[value:boolean];closed:[]}>()
const key={}
const body=ref<HTMLElement>()
function close(){if(!props.busy)emit('update:modelValue',false)}
function escape(event:KeyboardEvent){if(event.key==='Escape'&&isTopDialog(key)&&props.modelValue&&!document.querySelector('.van-dialog')){event.stopImmediatePropagation();close()}}
function businessClose(){if(props.modelValue&&isTopDialog(key))emit('update:modelValue',false)}
watch(()=>props.modelValue,open=>{if(open){activateDialog(key);window.addEventListener('keydown',escape);window.addEventListener('native:close-dialog',businessClose)}else{removeDialog(key);window.removeEventListener('keydown',escape);window.removeEventListener('native:close-dialog',businessClose)}},{immediate:true})
onBeforeUnmount(()=>{removeDialog(key);window.removeEventListener('keydown',escape);window.removeEventListener('native:close-dialog',businessClose)})
</script>
<template><van-popup :show="!!modelValue" position="bottom" teleport="body" class="n-dialog" :close-on-click-overlay="false" :lazy-render="true" safe-area-inset-bottom role="dialog" :aria-label="title" @closed="emit('closed')"><van-nav-bar :title="title||'详情'" left-text="返回" left-arrow @click-left="close" /><div v-if="modelValue||!destroyOnClose" ref="body" class="n-dialog-body"><slot /></div><ScrollTop v-if="modelValue" :target="body" in-dialog/><footer v-if="$slots.footer" class="n-dialog-actions"><slot name="footer" /></footer></van-popup></template>
