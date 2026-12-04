<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { dataset, type Row } from '@skzz/libs-base'
import { useDataService } from '../services/client'
import { showSuccessToast } from 'vant'
import Dialog from '../ui/Dialog.vue'

const props = defineProps<{ record: Row }>()
const emit = defineEmits<{ close: [] }>()
const service = useDataService('appointmentList')
const preview = ref<{ stage: string; text: string; token: string; recipients: { name: string }[] }>()
const text = ref('')
const loading = ref(true)
const sending = ref(false)
const error = ref('')
const input = { id: String(props.record.id), kind: props.record.recordKind || 'appointment' }
const requestKey = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('')

onMounted(async () => {
  try {
    const response = await service.button('remind').query({ 'appointmentReminder.preview': input }, { skipErrorMessage: true })
    const result = dataset(response, 'appointmentReminder.preview') as Row
    preview.value = result.data ?? result
    text.value = preview.value!.text
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '无法读取当前催办环节'
  } finally {
    loading.value = false
  }
})

async function send() {
  if (!preview.value || !text.value.trim() || sending.value) return
  sending.value = true
  error.value = ''
  try {
    const response = await service.button('remind').exec({
      'appointmentReminder.send': { ...input, token: preview.value.token, text: text.value.trim(), requestKey },
    }, { skipErrorMessage: true })
    const result = dataset(response, 'appointmentReminder.send') as Row
    showSuccessToast(`已提交催办，涉及 ${(result.data ?? result).recipientCount} 位办理人`)
    emit('close')
  } catch (cause) {
    error.value = cause instanceof Error ? cause.message : '催办提交失败，请重试'
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <Dialog :model-value="true" title="面试安排催办" :busy="sending" @update:model-value="emit('close')">
    <van-notice-bar v-if="error" :text="error" wrapable />
    <p v-if="loading" role="status">正在读取当前环节…</p>
    <section v-if="preview" class="n-section">
      <van-cell title="当前环节" :value="preview.stage" />
      <van-cell title="办理人" :value="preview.recipients.map(person => person.name).join('、')" />
      <van-field v-model="text" label="催办事项" name="reminderText" type="textarea" rows="4"
        maxlength="240" show-word-limit required :disabled="sending" />
    </section>
    <template #footer>
      <van-button :disabled="sending" @click="emit('close')">取消</van-button>
      <van-button type="primary" :loading="sending" :disabled="!preview || !text.trim()" @click="send">发送催办</van-button>
    </template>
  </Dialog>
</template>
