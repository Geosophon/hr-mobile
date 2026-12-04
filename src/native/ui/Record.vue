<script setup lang="ts">
import {computed} from 'vue'
import {recordLabels,stateLabels} from './labels'
import {detailPresentation,type DetailNode} from './detail-presentation'
import StatusValue from './StatusValue.vue'
const props=withDefaults(defineProps<{value?:any;labels?:Record<string,string>;node?:DetailNode}>(),{labels:()=>({})})
const presentation=computed(()=>props.node||detailPresentation(props.value,{...recordLabels,...props.labels},stateLabels))
</script>
<template>
 <dl v-if="presentation?.kind==='object'" class="n-record"><template v-for="item in presentation.children" :key="item.key"><div v-if="item.kind==='value'"><dt>{{item.label}}</dt><dd><StatusValue :field="item.key" :value="item.value"/></dd></div><details v-else><summary>{{item.label}}<span v-if="item.kind==='array'">（{{item.children?.length}}）</span></summary><Record :node="item"/></details></template></dl>
 <div v-else-if="presentation?.kind==='array'" class="n-record-items"><Record v-for="(item,index) in presentation.children" :key="index" :node="item"/></div>
 <p v-else-if="presentation" class="n-paragraph"><StatusValue :field="presentation.key" :value="presentation.value"/></p>
</template>
