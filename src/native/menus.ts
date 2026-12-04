import { computed } from 'vue'
import { useMenuStore } from '@skzz/libs-base'
import { mobileMenus, menuLeaves } from '../mobile-policy'
export function useMobileMenus() {
  const store = useMenuStore()
  const tree = computed(() => mobileMenus(store.getMenuTree || []))
  const leaves = computed(() => menuLeaves(tree.value))
  const task = computed(() => leaves.value.find(item => item.id === 'interviewTaskList'))
  // Notifications in recruitment are delivery/operations records, not a personal inbox.
  const offers = computed(() => leaves.value.find(item => item.id === 'offerList'))
  return { tree, leaves, task, offers }
}
