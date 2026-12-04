<script setup lang="ts">
import {nextTick,onBeforeUnmount,ref,watch} from 'vue'
import CallOutput from './CallOutput.vue'
import {consumeDebugStream} from '@native/domain/agentStream'
import {mergeCall,type CallRow} from '@native/domain/agentCallFeed'
const props=defineProps<{url:string;headers:Record<string,string>;target:CallRow;business?:boolean;candidate?:boolean}>()
const records=ref<Record<string,CallRow>>({}),ids=ref<string[]>([]),metadata=ref<CallRow>({}),connected=ref(false),error=ref(''),output=ref<HTMLElement>()
let controller:AbortController|undefined,generation=0,reconnectTimer:ReturnType<typeof setTimeout>|undefined
async function connect(){
 controller?.abort();if(reconnectTimer)clearTimeout(reconnectTimer)
 const current=++generation,active=new AbortController();controller=active;connected.value=true;error.value=''
 let replay=true,reconnect=false
 try{const response=await fetch(props.url,{method:'POST',headers:{'Content-Type':'application/json',...props.headers},body:JSON.stringify(props.target),signal:active.signal})
  await consumeDebugStream(response,event=>{
   if(current!==generation)return
   const box=output.value,follow=!box||box.scrollHeight-box.scrollTop-box.clientHeight<80
   if(event.type==='feed'){if(replay){records.value={};replay=false}ids.value=((event.ids||[]) as unknown[]).map(String).reverse();metadata.value={...event}}
   else if(event.type==='call'){const change=event.call as CallRow;records.value[String(change.id)]=mergeCall(records.value[String(change.id)],change,!!event.reset)}
   else if(event.type==='done')reconnect=!!event.reconnect
   if(follow)nextTick(()=>{if(output.value)output.value.scrollTop=output.value.scrollHeight})
  },active.signal,{maxBytes:32*1024*1024,maxFrameChars:2*1024*1024})
 }catch(e:unknown){if(current===generation&&!active.signal.aborted)error.value=e instanceof Error?e.message:'调用记录连接中断，请重新连接'}
 finally{if(current===generation){connected.value=false;controller=undefined;if(reconnect)reconnectTimer=setTimeout(()=>connect(),500)}}
}
watch(()=>JSON.stringify(props.target),()=>connect(),{immediate:true})
onBeforeUnmount(()=>{generation++;controller?.abort();if(reconnectTimer)clearTimeout(reconnectTimer)})
</script>
<template><section class="n-section"><header><h3>{{metadata.statusText||'智能体调用记录'}}</h3><span class="n-muted">{{connected?'已连接，自动更新':'连接已结束'}}</span></header><p v-if="metadata.message" style="white-space:pre-line" class="n-muted">{{metadata.message}}</p><van-notice-bar v-if="error" :text="error" wrapable/><van-button v-if="!connected" class="n-link" icon="replay" @click="connect">重新连接</van-button><div ref="output" class="n-call-output" role="log" aria-live="polite" aria-label="智能体调用过程"><CallOutput v-for="id in ids.filter(id=>records[id])" :key="id" :call="records[id]"/><p v-if="!ids.length" class="n-muted">{{metadata.emptyMessage||'暂无调用记录，新的输出会自动显示'}}</p></div><p class="n-muted">收起后结束查看，后台调用继续。</p></section></template>
