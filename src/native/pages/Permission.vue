<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import { Constant, usePlatformStore } from '@skzz/libs-base'
import { showFailToast, showSuccessToast } from 'vant'
import { useDataService } from '../services/client'
import MobilePermissionPanel from '../features/PermissionPanel.vue'
import { applyPermissionUpdate, permissionUpdatePayload, type PermissionMenu, type PermissionButton } from '../../permission-policy'
const service = useDataService(), platform = usePlatformStore()
const applicationId = computed(() => platform.getApplication?.applicationId || '')
const tenantId = computed(() => platform.getTenant?.tenantId || '')
const clients = computed(() => Object.keys(platform.getApplication?.client || {}).map(value => ({label:value,value})))
const roles = ref<{label:string;value:string}[]>([]), menus = ref<PermissionMenu[]>([])
const client = ref(''), role = ref(''), loading = ref(false), rolesLoading = ref(false), saving = ref(false), error = ref('')
let roleRequest = 0, permissionRequest = 0, alive = true
async function loadRoles() {
  const request = ++roleRequest
  if (!applicationId.value || !tenantId.value) { rolesLoading.value = false; return }
  rolesLoading.value = true
  try {
    const result = await service.button('oper001').invoke({'role.roleScript':{applicationId:applicationId.value,tenantId:tenantId.value,requireConfig:Constant.RequireDataConfig}})
    if (!alive || request !== roleRequest) return
    const rows = result?.['role.roleScript'] ?? result
    const data = Array.isArray(rows) ? rows : rows?.data ?? rows?.datas ?? []
    roles.value = data.map((item:{roleId:string;roleName:string}) => ({value:item.roleId,label:item.roleName}))
  } catch { if (alive && request === roleRequest) error.value = '角色加载失败，请重试' }
  finally { if (alive && request === roleRequest) rolesLoading.value = false }
}
async function loadMenus() {
  const request = ++permissionRequest
  menus.value = []; error.value = ''; loading.value = false
  if (!applicationId.value || !tenantId.value || !client.value || !role.value) return
  loading.value = true
  try {
    const result = await service.button(Constant.BtnSearch).invoke({'permission.list':{applicationId:applicationId.value,tenantId:tenantId.value,client:client.value,roleId:role.value}})
    if (!alive || request !== permissionRequest) return
    const rows = result?.['permission.list'] ?? result
    const data = Array.isArray(rows) ? rows : rows?.datas ?? rows?.data
    menus.value = Array.isArray(data) ? data : []
  } catch { if (alive && request === permissionRequest) error.value = '权限加载失败，请重试' }
  finally { if (alive && request === permissionRequest) loading.value = false }
}
async function change(row:PermissionMenu, checked:boolean, button?:PermissionButton) {
  if (saving.value || loading.value) return
  const context = {applicationId:applicationId.value,tenantId:tenantId.value,client:client.value,roleId:role.value}
  const request = permissionRequest
  if (!clients.value.some(item => item.value === context.client) || !roles.value.some(item => item.value === context.roleId)) return
  saving.value = true
  try {
    await service.button(Constant.BtnModify).invoke(permissionUpdatePayload(context,row,checked,button))
    if (!alive || request !== permissionRequest) return
    applyPermissionUpdate(row,checked,button)
    showSuccessToast('权限已保存')
  } catch { if (alive) showFailToast('保存失败，请刷新核对后重试') }
  finally { if (alive) saving.value = false }
}
async function retry() { error.value = ''; await loadRoles(); if (!error.value) await loadMenus() }
watch([client,role],loadMenus)
watch([applicationId,tenantId],() => { client.value='';role.value='';roles.value=[];menus.value=[];error.value='';void loadRoles() },{immediate:true})
onBeforeUnmount(() => { alive=false;roleRequest++;permissionRequest++ })
</script>
<template><section class="n-padded"><MobilePermissionPanel v-model:client="client" v-model:role="role" :clients="clients" :roles="roles" :menus="menus" :loading="loading" :roles-loading="rolesLoading" :saving="saving" :error="error" @change="change" @retry="retry" /></section></template>
