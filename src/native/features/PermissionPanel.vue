<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import MobileSelect from '../ui/Selector.vue'
import { permissionEntries, type PermissionMenu, type PermissionButton } from '../../permission-policy'
const props = defineProps<{
  client: string; role: string; clients: {label:string;value:string}[]; roles: {label:string;value:string}[]
  menus: PermissionMenu[]; loading?: boolean; rolesLoading?: boolean; error?: string; saving?: boolean
}>()
const emit = defineEmits<{
  'update:client': [value:string]; 'update:role': [value:string]; retry: []
  change: [row:PermissionMenu, checked:boolean, button?:PermissionButton]
}>()
const keyword = ref(''), expanded = ref<string[]>([])
const ready = computed(() => !!props.client && !!props.role)
const entries = computed(() => permissionEntries(props.menus, keyword.value))
const total = computed(() => permissionEntries(props.menus).length)
const roleLabel = computed(() => props.roles.find(role => role.value === props.role)?.label)
watch(() => [props.client, props.role], () => { expanded.value = []; keyword.value = '' })
function selected(row:PermissionMenu) { return (row.btns || []).filter(button => button.checked).length }
</script>
<template>
  <section class="mobile-permission" :aria-busy="loading || saving">
    <header class="mobile-permission-context">
      <div class="mobile-permission-selectors">
        <label><span>客户端</span><MobileSelect :model-value="client" :options="clients" :disabled="saving" placeholder="选择客户端" aria-label="选择客户端" @update:model-value="emit('update:client', String($event || ''))" /></label>
        <label><span>角色</span><MobileSelect :model-value="role" :options="roles" :disabled="saving || rolesLoading" :loading="rolesLoading" filterable placeholder="选择角色" aria-label="选择角色" @update:model-value="emit('update:role', String($event || ''))" /></label>
      </div>
      <p v-if="ready" class="mobile-permission-hint">正在配置 <strong>{{ roleLabel }}</strong> · 勾选后立即生效</p>
      <p v-else class="mobile-permission-hint">选择客户端和角色，查看对应的菜单与按钮权限</p>
    </header>
    <div v-if="error" class="mobile-permission-state" role="alert"><van-empty image="error" :description="error"><van-button size="small" type="primary" @click="emit('retry')">重新加载</van-button></van-empty></div>
    <van-empty v-else-if="!ready" image="search" description="请先选择客户端和角色" />
    <template v-else>
      <van-search v-model="keyword" placeholder="搜索菜单名称、编号或按钮" aria-label="搜索菜单和按钮" :disabled="loading" />
      <div class="mobile-permission-summary"><strong>菜单权限</strong><span v-if="!loading">{{ keyword.trim() ? `${entries.length} / ${total}` : total }} 个菜单</span><van-loading v-if="saving" size="14">保存中</van-loading></div>
      <van-loading v-if="loading" class="mobile-permission-loading" size="24" vertical>正在加载权限</van-loading>
      <van-empty v-else-if="!entries.length" :description="keyword.trim() ? '没有匹配的菜单或按钮' : '当前客户端暂无可配置菜单'" />
      <van-collapse v-else v-model="expanded" :border="false" class="mobile-permission-menus">
        <template v-for="entry in entries" :key="entry.row.menuId">
          <van-collapse-item v-if="entry.row.btns?.length" :name="entry.row.menuId" class="mobile-permission-menu">
            <template #title><div class="mobile-permission-menu-title"><small v-if="entry.path.length">{{ entry.path.join(' / ') }}</small><strong>{{ entry.row.menuName || entry.row.menuId }}</strong><small>{{ entry.row.menuId }}</small></div></template>
            <template #value><van-tag :type="selected(entry.row) ? 'primary' : 'default'" plain>{{ selected(entry.row) }}/{{ entry.row.btns.length }}</van-tag></template>
            <div class="mobile-permission-buttons-heading"><span>按钮权限</span><van-checkbox :model-value="selected(entry.row) === entry.row.btns.length" :indeterminate="selected(entry.row) > 0 && selected(entry.row) < entry.row.btns.length" :disabled="saving" icon-size="18" @update:model-value="emit('change', entry.row, $event)">全部按钮</van-checkbox></div>
            <div class="mobile-permission-buttons"><van-checkbox v-for="button in entry.row.btns" :key="button.buttonId" :model-value="!!button.checked" :disabled="saving" shape="square" icon-size="19" @update:model-value="emit('change', entry.row, $event, button)">{{ button.label || button.buttonId }}</van-checkbox></div>
          </van-collapse-item>
          <van-cell v-else class="mobile-permission-directory" :icon="entry.row.children?.length ? 'folder-o' : 'apps-o'"><template #title><div class="mobile-permission-menu-title"><small v-if="entry.path.length">{{ entry.path.join(' / ') }}</small><strong>{{ entry.row.menuName || entry.row.menuId }}</strong></div></template><template #value><span>{{ entry.row.children?.length ? '目录' : '无按钮' }}</span></template></van-cell>
        </template>
      </van-collapse>
    </template>
  </section>
</template>
<style scoped>
.mobile-permission{width:100%;min-width:0;padding-bottom:16px}
.mobile-permission-context{padding:16px;background:#fff;border-radius:14px}
.mobile-permission-selectors{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.mobile-permission-selectors label{min-width:0;display:grid;gap:8px;font-size:13px;color:#64748b}
.mobile-permission-selectors :deep(.mobile-select-trigger){height:44px;border-radius:9px;background:#f6f7fa;border-color:#ebedf0;font-size:14px}
.mobile-permission-selectors :deep(.van-button__text){min-width:0;max-width:100%;display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%}
.mobile-permission-selectors :deep(.van-button__text>span){overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mobile-permission-hint{font-size:12px;line-height:1.7;color:#86909c;margin:12px 0 0;overflow-wrap:anywhere}
.mobile-permission-hint strong{font-weight:500;color:#475569}
.mobile-permission :deep(.van-search){padding:12px 0 4px;background:transparent}
.mobile-permission :deep(.van-search__content){background:#fff;border-radius:10px}
.mobile-permission-summary{display:flex;align-items:center;gap:10px;padding:16px 2px 12px;font-size:12px;color:#86909c}
.mobile-permission-summary strong{font-size:16px;color:#202938;margin-right:auto}
.mobile-permission-menus{display:grid;gap:10px}
.mobile-permission-menu,.mobile-permission-directory{overflow:hidden;border-radius:12px;background:#fff}
.mobile-permission-menu :deep(>.van-cell){align-items:center;padding:14px 16px}
.mobile-permission-menu :deep(.van-cell__title){min-width:0;flex:1}
.mobile-permission-menu :deep(.van-cell__value){flex:none;padding-left:10px}
.mobile-permission-menu-title{display:grid;gap:3px;line-height:1.5;overflow-wrap:anywhere}
.mobile-permission-menu-title strong{font-size:15px;font-weight:600;color:#273449}
.mobile-permission-menu-title small{font-size:11px;color:#8b95a5}
.mobile-permission-menu :deep(.van-collapse-item__content){padding:0 16px 16px}
.mobile-permission-buttons-heading{border-top:1px solid #f1f2f5;padding:14px 0;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;color:#86909c}
.mobile-permission-buttons-heading :deep(.van-checkbox__label){font-size:12px;color:#475569}
.mobile-permission-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.mobile-permission-buttons :deep(.van-checkbox){padding:10px 8px;background:#f7f8fa;border-radius:8px;align-items:flex-start;min-width:0}
.mobile-permission-buttons :deep(.van-checkbox__label){font-size:13px;line-height:20px;overflow-wrap:anywhere}
.mobile-permission-directory{padding:12px 16px;align-items:center}
.mobile-permission-directory :deep(.van-cell__value){flex:none;font-size:11px;color:#a0a8b5}
.mobile-permission-directory :deep(.van-icon){color:#8b95a5}
.mobile-permission-loading{padding:48px 0}
</style>
