<script setup lang="ts">
import Dialog from '../ui/Dialog.vue'
defineProps<{open:boolean;people:any[];choose:boolean}>()
const emit=defineEmits<{'update:open':[boolean];select:[any]}>()
</script>
<template><Dialog :model-value="open" :title="choose?'选择有意愿的面试官':'面试意愿'" @update:model-value="emit('update:open',$event)"><van-empty v-if="!people.length" description="暂无有效面试意愿"/><van-cell v-for="person in people" :key="String(person.employeeId)" :title="person.employeeName" ><template #label><p>可面试职位：{{person.jobNames||'未配置'}}</p><p v-if="person.unavailableReason">{{person.unavailableReason}}</p></template><template #right-icon><van-button v-if="choose" size="small" type="primary" :disabled="!person.canSelect" @click="emit('select',person)">选择并安排</van-button></template></van-cell><template #footer><van-button v-if="choose" type="primary" block @click="emit('select',undefined)">忽略，按原流程匹配</van-button></template></Dialog></template>
