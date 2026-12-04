<script setup lang="ts">
import { computed, ref } from 'vue'
const included = defineModel<number[]>('included', { default: () => [] })
const excluded = defineModel<number[]>('excluded', { default: () => [] })
const customRound = ref(4)
const extra = ref<number[]>([])
const rounds = computed(() => [...new Set([1, 2, 3, ...extra.value, ...(included.value || []), ...(excluded.value || [])])].sort((a, b) => a - b))
function label(round: number) { return ({ 1: '初面', 2: '二面', 3: '三面' } as Record<number, string>)[round] || `第${round}轮面试` }
function addRound() { if (Number.isInteger(customRound.value) && customRound.value >= 1 && customRound.value <= 10000) extra.value = [...new Set([...extra.value, customRound.value])] }
</script>
<template>
  <section class="n-rounds" aria-label="面试轮次">
    <h3>面试轮次</h3>
    <p>默认留空表示不限轮次。勾选参加轮次后仅参加所选轮次；排除轮次不参与排期。</p>
    <van-cell-group inset title="参加轮次（留空不限）">
      <van-checkbox-group v-model="included"><van-cell v-for="round in rounds" :key="round" :title="label(round)"><template #right-icon><van-checkbox :name="round" :disabled="(excluded || []).includes(round)" :aria-label="`参加${label(round)}`"/></template></van-cell></van-checkbox-group>
    </van-cell-group>
    <van-cell-group inset title="排除轮次（留空不排除）">
      <van-checkbox-group v-model="excluded"><van-cell v-for="round in rounds" :key="round" :title="label(round)"><template #right-icon><van-checkbox :name="round" :disabled="(included || []).includes(round)" :aria-label="`排除${label(round)}`"/></template></van-cell></van-checkbox-group>
    </van-cell-group>
    <van-cell title="其他轮次"><template #value><van-stepper v-model="customRound" integer :min="1" :max="10000" aria-label="其他面试轮次"/></template></van-cell>
    <van-button block size="small" @click="addRound">添加到可选轮次</van-button>
  </section>
</template>
<style scoped>.n-rounds{margin:20px 0}.n-rounds h3{font-size:16px}.n-rounds p{font-size:13px;line-height:1.7;color:var(--van-text-color-2)}.n-rounds :deep(.van-cell-group--inset){margin:0}.n-rounds :deep(.van-cell-group__title--inset){padding-left:0}</style>
