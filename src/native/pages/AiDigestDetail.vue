<script setup lang="ts">
import {ref,watch} from 'vue'
import {useRoute,useRouter} from 'vue-router'
import {dataset} from '@skzz/libs-base'
import {useDataService} from '../services/client'
import {digestLabels,digestTime} from '../domain/aiDigest'
import CallOutput from '../features/CallOutput.vue'
const route=useRoute(),router=useRouter(),service=useDataService('aiDigestView'),record=ref<any>(),busy=ref(false),error=ref('')
let sequence=0
async function load(){const token=++sequence;busy.value=true;error.value='';record.value=undefined;try{const result:any=dataset(await service.button('detail').query({'aiDigest.receivedDetail':{id:String(route.params.digestId)}}),'aiDigest.receivedDetail');if(token===sequence)record.value=result?.data??result}catch(cause){if(token===sequence)error.value=cause instanceof Error?cause.message:'快递读取失败'}finally{if(token===sequence)busy.value=false}}
function source(value:unknown){try{const uri=new URL(String(value));return uri.protocol==='https:'?uri.href:undefined}catch{return undefined}}
watch(()=>route.params.digestId,load,{immediate:true})
</script>
<template><main class="n-page digest-detail"><van-nav-bar title="AI前沿快递" left-text="返回" left-arrow right-text="刷新" @click-left="router.back()" @click-right="load"/><van-loading v-if="busy"/><van-notice-bar v-if="error" :text="error" wrapable/><template v-if="record"><section class="n-section"><h1>{{record.title}}</h1><p class="n-muted">{{digestLabels[record.state]||record.state}} · {{digestTime(record.publishedAt||record.foundTime)}} · {{record.itemCount}} 条</p><van-notice-bar v-if="record.degradation||record.errorMessage" :text="record.degradation||record.errorMessage" wrapable/><p v-if="record.observation">{{record.observation}}</p></section>
<section v-if="record.settingsSnapshot" class="n-section">
  <h2>本次采集设置</h2>
  <p class="n-muted">只读 · {{digestLabels[record.triggerKind]||record.triggerKind}} · 目标 {{record.targetCount}} 条</p>
  <p>采集范围 {{digestTime(record.windowStart)}} 至 {{digestTime(record.windowEnd)}}</p>
  <p>采集时选择的接收人 <span v-for="(person,index) in record.settingsSnapshot.recipients" :key="person.value">{{Number(index)>0?'、':''}}{{person.label||('用户 '+person.value)}}</span><span v-if="!record.settingsSnapshot.recipients?.length">未选择</span></p>
  <p v-if="!record.settingsSnapshot.capturedAtCollection" class="n-muted">历史记录按已保存的任务快照展示，未记录的姓名显示用户 ID。</p>
  <section v-for="category in record.settingsSnapshot.categories" :key="category.code" class="snapshot-category">
    <h3>{{category.name||digestLabels[category.code]||category.code}} · {{category.count}} 条</h3>
    <pre>{{category.prompt||'未记录提示词'}}</pre>
  </section>
</section>
<section v-if="record.calls" class="n-section">
  <h2>大模型流式输出过程</h2>
  <section v-for="(call,index) in record.calls" :key="call.id">
    <p class="n-muted">第 {{Number(index)+1}} 次调用 · {{digestTime(call.foundTime)}}</p>
    <CallOutput :call="call"/>
  </section>
  <van-empty v-if="!record.calls.length" description="该次采集尚未产生模型调用记录"/>
</section>
<van-empty v-if="!record.items?.length" :description="record.errorMessage||'快递正在准备中，可稍后刷新'"/><article v-for="(item,index) in record.items" :key="item.candidateId" class="n-section"><p class="category">{{digestLabels[item.category]}} <span v-if="item.supplemental">· 补充精选</span></p><h2>{{Number(index)+1}}. {{item.title}}</h2><p>{{item.summary}}</p><h3>来源事实</h3><div v-for="fact in item.facts" :key="fact.quote"><p>{{fact.text}}</p><blockquote>{{fact.quote}}</blockquote></div><h3>AI 解读</h3><p>{{item.analysis}}</p><h3>适用场景</h3><p>{{item.scenarios}}</p><h3>可用状态与限制</h3><p>{{item.availability}}</p><p>{{item.limitations}}</p><a v-if="source(item.sourceUrl)" :href="source(item.sourceUrl)" target="_blank" rel="noopener noreferrer">{{item.sourceName}} · {{digestTime(item.publishedAt)}} · 查看原文</a></article><section v-if="record.deliveries?.length" class="n-section"><h2>发送记录</h2><p v-for="(person,index) in record.deliveries" :key="Number(index)">{{person.recipientName}} · {{digestLabels[person.state]||person.state||'待发送'}} {{person.errorMessage}}</p></section></template></main></template>
<style scoped>.snapshot-category{padding:12px 0;border-bottom:1px solid var(--van-border-color)}.snapshot-category pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit;font-size:13px;margin:8px 0;padding:12px;background:#f8fafc;border-radius:8px}.digest-detail{line-height:1.9;overflow-wrap:anywhere}.digest-detail h1{font-size:21px}.digest-detail h2{font-size:18px}.digest-detail h3{font-size:14px;margin-bottom:4px}.digest-detail p{white-space:pre-wrap;margin:8px 0}.category{font-size:13px;color:#2563eb}blockquote{margin:8px 0;padding:10px 14px;background:#f8fafc;border-left:3px solid #cbd5e1;color:#64748b;font-size:13px}.digest-detail a{color:#2563eb}</style>
