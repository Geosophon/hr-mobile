<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { reportValue, useRecruitmentSummary } from '../domain/recruitmentSummary'
import Action from '../ui/Action.vue'
import Dialog from '../ui/Dialog.vue'
import List from '../ui/List.vue'
import Selector from '../ui/Selector.vue'

const { state, dirty, search, reset, changePage, refresh, exportWorkbook } = useRecruitmentSummary()
const sortOpen = ref(false)
const draftSorts = ref<typeof state.sorts>([])
const directions = [{ value: 'asc', label: '升序' }, { value: 'desc', label: '降序' }]
const page = computed(() => ({ page: state.page, pageSize: state.pageSize }))
const columns = computed(() => (state.config?.columns ?? []).map(column => ({
  ...column, title: column.group ? column.group + column.title : column.title,
})))
const filters = computed(() => state.config && [{
  formItems: state.config.filters.map(field => {
    const item = { id: field.field, model: field.field }
    const attrs = { label: field.title, clearable: true }
    if (field.kind === 'search') {
      return { ...item, type: 'ZZInput', attrs: { ...attrs, placeholder: '请输入', maxlength: 120 } }
    }
    if (field.kind === 'select') {
      return { ...item, type: 'ZZSelect', options: field.options, attrs: { ...attrs, placeholder: '全部' + field.title, multiple: true } }
    }
    return { ...item, type: 'ZZDatePicker', attrs: { ...attrs, type: 'daterange', valueFormat: 'YYYY-MM-DD' } }
  }),
}])

function more() {
  if (!state.busy && state.loaded && state.page * state.pageSize < state.total) {
    void changePage(state.page + 1)
  }
}
function openSort() {
  draftSorts.value = state.sorts.map(sort => ({ ...sort }))
  sortOpen.value = true
}
function chooseSortField(index: number, field?: string) {
  draftSorts.value[index]!.field = field || ''
  if (!field) {
    const selected = draftSorts.value.filter(item => item.field)
    draftSorts.value = [...selected, ...Array.from({ length: 3 - selected.length }, () => ({ field: '', direction: 'asc' as const }))]
  }
}
function applySort() {
  state.sorts = draftSorts.value
  sortOpen.value = false
  void search()
}
function clearSort() {
  draftSorts.value = draftSorts.value.map(() => ({ field: '', direction: 'asc' }))
  applySort()
}
onMounted(search)
</script>

<template>
  <List
    v-model:condition="state.input"
    menu-id="recruitmentSummary"
    title-field="candidateName"
    :rows="state.rows"
    :columns="columns"
    :filters="filters"
    :count="state.total"
    :page="page"
    :format="reportValue"
    :loading="state.busy"
    :error="state.issue"
    empty-description="暂无匹配记录"
    @search="search"
    @reset="reset"
    @refresh="refresh"
    @more="more"
  >
    <template #top>
      <van-notice-bar v-if="state.exportIssue" :text="state.exportIssue" wrapable />
    </template>
    <template #summary>
      <div v-if="state.config" class="report-actions">
        <van-button v-if="state.config.sortOptions.length" class="n-link" :disabled="state.busy" @click="openSort">排序</van-button>
        <Action menu-id="recruitmentSummary" :button="{ buttonId: 'export', label: '导出 Excel' }" :busy="state.exporting" :disabled="!state.loaded || state.busy || dirty" @action="exportWorkbook" />
      </div>
    </template>
    <Dialog v-model="sortOpen" title="组合排序">
      <section v-for="(item, index) in draftSorts" :key="index" class="n-section">
        <h3>第{{ index + 1 }}字段</h3>
        <Selector :model-value="item.field" label="排序字段" :options="state.config?.sortOptions.filter(option => !draftSorts.some((other, i) => i !== index && other.field === option.value))" :disabled="index > 0 && !draftSorts[index - 1]?.field" clearable @update:model-value="chooseSortField(index, $event)" />
        <Selector v-model="item.direction" label="排序方向" :options="directions" :disabled="!item.field" />
      </section>
      <template #footer>
        <van-button @click="clearSort">重置排序</van-button>
        <van-button type="primary" @click="applySort">应用排序</van-button>
      </template>
    </Dialog>
  </List>
</template>

<style scoped>
.report-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}
</style>
