<script setup lang="ts">
import { computed, ref } from 'vue'
import { showToast } from 'vant'
import Selector from '../ui/Selector.vue'
const model = defineModel<string[]>({ required: true })
type JobOption = { value: string; label: string; categoryId?: string; categoryName?: string; archived?: boolean }
const props = defineProps<{ options: JobOption[]; disabled?: boolean }>()
const category = ref('')
const categories = computed(() => [...new Map(props.options.filter(job => job.categoryId).map(job => [String(job.categoryId), { value: String(job.categoryId), label: job.categoryName || '未命名分类' }])).values()])
const visible = computed(() => props.options.filter(job => !category.value || String(job.categoryId) === category.value))
const choices = computed(() => props.options.filter(job => visible.value.includes(job) || model.value.includes(job.value)).map(job => ({ ...job, disabled: job.archived && !model.value.includes(job.value) })))
function addVisible() {
  const ids = [...new Set([...model.value, ...visible.value.filter(job => !job.archived).map(job => job.value)])]
  if (ids.length > 1000) { showToast('最多选择1000个职位，请缩小筛选范围'); return }
  model.value = ids
}
</script>
<template><section><Selector v-model="category" :options="categories" label="按分类筛选" clearable :disabled="disabled"/><van-button size="small" :disabled="disabled || !visible.length" @click="addVisible">添加筛选出的职位</van-button><Selector v-model="model" :options="choices" multiple :max="1000" clearable label="可面试职位" :disabled="disabled"/><p class="n-scope-note">仅匹配已选职位；未选择时不参与新排期。按分类添加只包含当前职位，新增职位需另行配置。</p></section></template>
<style scoped>.n-scope-note{color:var(--van-text-color-2);font-size:12px;line-height:1.6;padding:0 12px}section>.van-button{margin:8px 12px}</style>
