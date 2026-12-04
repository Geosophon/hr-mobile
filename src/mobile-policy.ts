export interface MobileMenu {
  id: string; title: string; path: string; icon: string; children: MobileMenu[]
}
interface SourceMenu {
  menuId?: string; menuName?: string; menuIcon?: string; routerPath?: string; path?: string; name?: string
  isHidden?: boolean | number | string
  meta?: { title?: string; hidden?: boolean; isHidden?: boolean | number }; children?: SourceMenu[]
}
const hidden = (value: unknown) => value === true || value === 1 || value === '1' || value === 'true'
export function mobileMenus(source: SourceMenu[], parent = ''): MobileMenu[] {
  return source.filter(item => !hidden(item.isHidden) && !hidden(item.meta?.hidden) && !hidden(item.meta?.isHidden)).flatMap(item => {
    const raw = item.routerPath || item.path || ''
    const path = raw.startsWith('/') ? raw : `${parent}/${raw}`.replace(/\/+/g, '/')
    const children = mobileMenus(item.children || [], path)
    if (item.children?.length && !children.length) return []
    // External and protocol-relative destinations never become internal app entries.
    if (!children.length && (!raw || /^[a-z]+:/i.test(raw) || raw.startsWith('//'))) return []
    return [{ id: String(item.menuId || item.name || path), title: String(item.menuName || item.meta?.title || item.name || '功能'), path,
      icon: item.menuIcon || 'Grid', children }]
  })
}
export function menuLeaves(tree: MobileMenu[]): MobileMenu[] {
  return tree.flatMap(item => item.children.length ? menuLeaves(item.children) : [item])
}
export function menuGroups(tree: MobileMenu[], keyword = '') {
  const query = keyword.trim().toLowerCase()
  const roots = tree.filter(item => item.id !== 'dashboard' && item.path !== '/dashboard')
  return roots.map(root => ({ ...root, children: menuLeaves([root]).filter(item => !query || `${root.title} ${item.title}`.toLowerCase().includes(query)) }))
    .filter(group => group.children.length)
}
export function pageState(page: number, pageSize: number, total: number) {
  const pages = Math.max(1, Math.ceil(Math.max(0, total || 0) / Math.max(1, pageSize || 20)))
  const current = Math.max(1, Math.min(page || 1, pages))
  return { pages, current, previous: current > 1, next: current < pages }
}
