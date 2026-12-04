<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { dataset } from '@skzz/libs-base'
import { showFailToast, showSuccessToast } from 'vant'
import { useDataService } from '../services/client'
import Dialog from '../ui/Dialog.vue'
import Selector from '../ui/Selector.vue'
const open = defineModel<boolean>({ required: true })
const props = defineProps<{ jobId?: string }>()
const emit = defineEmits<{ saved: [] }>()
type Option = { value: string; label: string; disabled: boolean; includedRounds: number[]; excludedRounds: number[] }
type Configuration = { id: string; title: string; interviewerRevision: number; interviewerIds: string[]; options: Option[] }
const service = useDataService('jobList'), form = ref<Configuration>(), busy = ref(false), error = ref('')
const options = computed(() => (form.value?.options || []).map(option => ({ ...option, disabled: option.disabled && !form.value?.interviewerIds.includes(option.value), label: `${option.label} · ${option.includedRounds.length ? '参加第' + option.includedRounds.join('、') + '轮' : '不限轮次'}${option.excludedRounds.length ? '；排除第' + option.excludedRounds.join('、') + '轮' : ''}${option.disabled ? ' · 已停用或无确认权限' : ''}` })))
let generation = 0
watch(() => [open.value, props.jobId], async () => {
  const current = ++generation
  if (!open.value || !props.jobId) { busy.value = false; return }
  busy.value = true; error.value = ''; form.value = undefined
  try { const response = await service.button('configureInterviewers').query({ 'job.interviewers': { id: props.jobId } }); const result: any = dataset(response, 'job.interviewers'); if (current === generation) form.value = result?.data ?? result }
  catch (failure: any) { if (current === generation) error.value = failure?.message || '面试官配置读取失败，请返回后重试' }
  finally { if (current === generation) busy.value = false }
})
async function save() {
  if (busy.value || !form.value) return
  busy.value = true
  try {
    await service.button('configureInterviewers').exec({ 'job.saveInterviewers': { id: form.value.id, expectedInterviewerRevision: form.value.interviewerRevision, interviewerIds: form.value.interviewerIds } })
    showSuccessToast('面试官配置已保存'); open.value = false; emit('saved')
  } catch (failure: any) { showFailToast(failure?.message || '面试官配置未保存') }
  finally { busy.value = false }
}
</script>
<template><Dialog v-model="open" :title="(form?.title || '职位') + ' · 配置面试官'" :busy="busy"><van-loading v-if="busy"/><van-notice-bar v-if="error" :text="error" wrapable/><template v-if="form"><p class="n-config-note">名单独立保存，撤销或重新发布后仍保留；已有任务和安排继续保留。</p><Selector v-model="form.interviewerIds" :options="options" multiple :max="1000" clearable :disabled="busy" label="职位面试官"/><van-empty v-if="!form.options.length" description="暂无面试官，请先配置员工面试确认权限"/><p v-if="!form.interviewerIds.length" class="n-config-note">该职位尚未配置面试官，暂不参与人工面试匹配。</p></template><template #footer><van-button :disabled="busy" @click="open=false">取消</van-button><van-button type="primary" :disabled="!form" :loading="busy" @click="save">保存配置</van-button></template></Dialog></template>
<style scoped>.n-config-note{padding:0 12px;color:var(--van-text-color-2);font-size:13px;line-height:1.7}</style>
