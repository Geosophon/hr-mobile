<script setup lang="ts">
import {onBeforeUnmount,ref,watch} from 'vue'
const props=defineProps<{target?:HTMLElement;inDialog?:boolean}>(),visible=ref(false)
let current:HTMLElement|undefined
function update(){visible.value=!!current&&current.scrollTop>=300}
function scrollTop(){props.target?.scrollTo({top:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}
watch(()=>props.target,target=>{
 current?.removeEventListener('scroll',update)
 current=target;current?.addEventListener('scroll',update,{passive:true});update()
},{immediate:true})
onBeforeUnmount(()=>current?.removeEventListener('scroll',update))
</script>
<template><button v-if="visible" type="button" class="n-scroll-top" :class="{'in-dialog':inDialog}" aria-label="回到顶部" title="回到顶部" @click="scrollTop"><van-icon name="back-top"/></button></template>
<style scoped>
.n-scroll-top{position:fixed;right:max(16px,calc((100vw - 480px)/2 + 16px));bottom:calc(132px + env(safe-area-inset-bottom));z-index:20;display:grid;place-items:center;width:44px;height:44px;padding:0;border:1px solid #e7ebf1;border-radius:50%;background:#fff;color:var(--van-primary-color);box-shadow:0 4px 18px #2432471f;font-size:22px;cursor:pointer}.n-scroll-top.in-dialog{bottom:calc(88px + env(safe-area-inset-bottom))}.n-scroll-top:active{background:#edf3ff}.n-scroll-top:focus-visible{outline:2px solid var(--van-primary-color);outline-offset:2px}
</style>
