export interface PermissionButton { id?: string | number; buttonId: string; label?: string; checked?: boolean }
export interface PermissionMenu { menuId: string; menuName?: string; checkedAll?: boolean; btns?: PermissionButton[]; children?: PermissionMenu[] }
export interface PermissionContext { applicationId: string; tenantId: string; client: string; roleId: string }
export function permissionEntries(rows: PermissionMenu[], keyword = '') {
  const result: { row: PermissionMenu; path: string[] }[] = [], seen = new Set<PermissionMenu>()
  const visit = (menus: PermissionMenu[], path: string[]) => menus.forEach(row => {
    if (seen.has(row)) return
    seen.add(row)
    result.push({ row, path })
    visit(row.children || [], [...path, row.menuName || row.menuId])
  })
  visit(rows, [])
  const query = keyword.trim().toLowerCase()
  return query ? result.filter(({ row, path }) => [...path, row.menuName, row.menuId, ...(row.btns || []).map(button => button.label || button.buttonId)].join(' ').toLowerCase().includes(query)) : result
}
export function permissionUpdatePayload(context: PermissionContext, row: PermissionMenu, checked: boolean, button?: PermissionButton) {
  if (!context.applicationId || !context.tenantId || !context.client || !context.roleId) throw new Error('请先选择客户端和角色')
  // The shared screen updates the individual checkbox before submitting its row.
  const btns = (row.btns || []).map(item => item === button ? {...item,checked} : {...item})
  return { 'permission.modify': { id: button?.id, buttonId: button?.buttonId, btns, menuId: row.menuId, ...context, checked } }
}
export function applyPermissionUpdate(row: PermissionMenu, checked: boolean, button?: PermissionButton) {
  if (button) button.checked = checked
  else (row.btns || []).forEach(item => { item.checked = checked })
  row.checkedAll = !!row.btns?.length && row.btns.every(item => item.checked)
}
