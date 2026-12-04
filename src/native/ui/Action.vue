<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useMenuStore, setOp } from '@skzz/libs-base'
import { showConfirmDialog } from 'vant'
import { authorizedButton } from '../../control-policy'
const props=defineProps<{button:any;menuId?:string;primary?:boolean;busy?:boolean;disabled?:boolean;local?:boolean}>()
const emit=defineEmits<{action:[button:any]}>()
const route=useRoute(),menus=useMenuStore()
const id=computed(()=>props.menuId||String(route.meta.menuId||''))
const requested=computed(()=>typeof props.button==='string'?{buttonId:props.button}:props.button)
const definition=computed(()=>props.local?requested.value:authorizedButton(menus.buttons?.[id.value],requested.value))
async function click(){if(!definition.value||props.busy||props.disabled)return;const button=definition.value;if(button.isInfo){try{await showConfirmDialog({title:button.infoTitle||'确认操作',message:button.info||`确认${button.label||button.buttonId}吗？`})}catch{return}}if(!props.local)setOp(id.value,String(button.buttonId));emit('action',button)}
</script>
<template><van-button v-if="definition" :type="primary?'primary':definition.type==='danger'?'danger':'primary'" :class="{'n-link':!primary}" :loading="busy" :disabled="disabled" :block="primary" native-type="button" @click="click">{{definition.label||definition.buttonName||definition.buttonId}}</van-button></template>
