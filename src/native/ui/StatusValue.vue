<script setup lang="ts">
import {computed} from 'vue'
import {statusTone} from './status-tone'
const props=defineProps<{field:string;value?:any;label?:any}>()
const tone=computed(()=>statusTone(props.field,props.value,props.label))
</script>
<template><span :class="tone?['n-status','n-status--'+tone]:undefined">{{label??value}}</span></template>
<style scoped>
.n-status{display:inline-block;max-width:100%;padding:2px 8px;border-radius:6px;font-size:12px;font-weight:500;line-height:1.6;white-space:normal;overflow-wrap:anywhere;vertical-align:middle}
.n-status--warning{color:#925200;background:#fff3db}
.n-status--info{color:#1d4ed8;background:#eaf1ff}
.n-status--success{color:#167047;background:#e7f6ed}
.n-status--danger{color:#b42332;background:#feebee}
.n-status--neutral{color:#596579;background:#eef0f4}
</style>
