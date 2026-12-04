<script setup lang="ts">
import {reactive} from 'vue';import {useBusinessState} from '../logic/views/interviewers/InterviewTimeSelector.state.js';import Selector from '../ui/Selector.vue'
const props=withDefaults(defineProps<{ranges:any[];single?:boolean;initialSlot?:any;defaultDuration?:number;allowCustom?:boolean;availability?:any}>(),{ranges:()=>[]}),vm:any=reactive(useBusinessState(props))
defineExpose({validate:vm.validate})
</script>
<template><section class="n-section"><h3>{{single?'选择面试时间':'可面试时段（可多选）'}}</h3><p class="n-muted">{{single?'请选择一个面试时间段。':allowCustom?'请提供多个您可参加的面试时段，供 HR 和应聘者选择具体时间。默认预选可用时段；可增加时段并修改日期、开始时间和面试时长，手动填写不受可用时间范围限制。':'请提供多个可面试时段，供 HR 和应聘者选择具体时间。默认预选三段；每段均可更换日期及上午、下午，并选择范围内的其他开始时间，也可增加时间段。'}}以下时间均为北京时间。</p><van-empty v-if="!ranges.length&&!allowCustom" description="暂无可选时间范围"/><article v-else class="time-choices"><div v-for="(choice,index) in vm.choices" :key="choice.key" class="time-row"><div class="time-main"><div v-if="allowCustom&&choice.rangeIndex===-1" class="custom-time"><input type="datetime-local" step="60" :aria-label="`第${Number(index)+1}段面试开始时间（北京时间）`" :value="vm.customTimeValue(choice.start)" @input="choice.start=vm.customTimeStart(($event.target as HTMLInputElement).value);vm.error=''"/><span v-if="choice.start" class="n-muted">{{vm.timePeriodLabel(choice.start)}} · {{vm.timeChoiceLabel(choice.start,vm.durationMinutes)}}</span></div><Selector v-else :model-value="vm.timeSlotValue(choice)" :label="`第${Number(index)+1}段面试时间`" :options="vm.slotOptions(choice)" @update:model-value="vm.changeSlot(choice,$event)"/></div><van-button v-if="!single" class="n-link" type="danger" :aria-label="`移除第${Number(index)+1}段时间`" @click="vm.choices.splice(index,1)">移除</van-button></div><van-button v-if="!single" :disabled="!vm.canAdd" class="n-link" icon="plus" @click="vm.add">增加时间段</van-button><p v-if="!single&&!allowCustom&&!vm.canAdd" class="n-muted">其余日期的上午、下午暂无可用时间。</p><van-field class="time-duration" label="面试时长（分钟）" label-width="auto"><template #input><van-stepper v-model="vm.durationMinutes" :min="1" :max="vm.durationLimit" integer/></template></van-field></article><van-notice-bar v-if="vm.error" :text="vm.error" wrapable/></section></template>
<style scoped>
.custom-time{display:flex;flex-direction:column;gap:8px;padding:10px 8px;min-width:0}.custom-time input{width:100%;min-width:0;box-sizing:border-box;border:0;background:transparent;font:inherit;color:inherit}
.time-row{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;border-bottom:1px solid var(--van-border-color);padding:12px 0}
.time-main{min-width:0;border:1px solid var(--van-border-color);border-radius:4px}
.time-main :deep(.van-cell){width:100%;padding:10px 8px;background:transparent;align-items:center}
.time-main :deep(.van-cell::after){display:none}
.time-main :deep(.van-cell__title){display:none}
.time-main :deep(.van-cell__value){flex:1;min-width:0;text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.time-main :deep(.van-cell__right-icon){flex-shrink:0;margin-left:8px}
.time-row>.van-button{white-space:nowrap}
.time-duration{padding-left:0;padding-right:0}
.time-duration :deep(.van-field__label){white-space:nowrap;margin-right:12px}
</style>
