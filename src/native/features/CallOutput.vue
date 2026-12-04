<script setup lang="ts">
import {computed} from 'vue'
import {callStreamText,type CallRow} from '../domain/agentCallFeed'
import {stateLabels} from '../ui/labels'
import Record from '../ui/Record.vue'
const props=defineProps<{call:CallRow}>()
const content=computed(()=>callStreamText(props.call,'content')),reasoning=computed(()=>callStreamText(props.call,'reasoning'))
const active=computed(()=>['queued','running','result_ready'].includes(props.call.state))
const error=computed(()=>props.call.errorMessage||(props.call.streamEvents||[]).filter((frame:CallRow)=>frame.type==='error').slice(-1)[0]?.message)
</script>
<template>
 <article class="call-output">
  <header><strong>{{call.name||call.modelName||'模型调用'}}</strong><span>{{stateLabels[String(call.state||call.status)]||'状态待确认'}}</span></header>
  <van-notice-bar v-if="error" :text="error" wrapable/>
  <p v-if="active&&!content" class="n-muted" role="status">{{reasoning?'模型正在思考，正文尚未开始输出':'等待模型开始输出…'}}</p>
  <details v-if="reasoning" open><summary>思考过程</summary><pre class="stream-text reasoning">{{reasoning}}</pre></details>
  <section v-if="content"><h4>输出内容</h4><pre class="stream-text">{{content}}</pre></section>
  <details><summary>调用详情</summary><Record :value="call"/></details>
 </article>
</template>
<style scoped>
.call-output{min-width:0;padding:12px 0;border-bottom:1px solid var(--van-border-color)}.call-output>header{display:flex;justify-content:space-between;gap:12px;font-size:13px}.call-output h4{margin:12px 0 8px}.call-output summary{padding:10px 0;font-size:13px}.stream-text{margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font-family:inherit;font-size:13px;line-height:1.7}.reasoning{color:var(--van-text-color-2)}
</style>
