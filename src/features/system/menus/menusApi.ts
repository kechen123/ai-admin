import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { menusUrl } from './menuModel'
import type { ManagedMenu, MenuFields, MenuRow, MenuTreeRow } from './menuModel'

export function fetchMenus(signal: AbortSignal) {
  return apiRequest<{ menus: ManagedMenu[] }>(menusUrl, { signal })
}

export function fetchMenuTree(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<MenuTreeRow>>(`${menusUrl}/tree?${listSearchParams(query)}`, { signal })
}

export function saveMenu(fields: MenuFields, id?: string) {
  return sendJson<MenuRow>(id ? `${menusUrl}/${id}` : menusUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteMenu(id: string) {
  return apiRequest<{ id: string }>(`${menusUrl}/${id}`, { method: 'DELETE' })
}
