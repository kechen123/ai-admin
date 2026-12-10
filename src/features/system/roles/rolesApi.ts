import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import type { Permission } from '@/app/auth/permissions'
import { rolesUrl } from './roleModel'
import type { ManagedRole, RoleFields, RoleMember, RoleOption, RoleRow } from './roleModel'

export function fetchRoles(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<RoleRow>>(`${rolesUrl}?${listSearchParams(query)}`, { signal })
}

export function fetchRoleMembers(id: string, signal: AbortSignal) {
  return apiRequest<{ members: RoleMember[] }>(`${rolesUrl}/${id}/members`, { signal })
}

export function fetchRoleOptions(signal: AbortSignal) {
  return apiRequest<{ roles: RoleOption[] }>(`${rolesUrl}/options`, { signal })
}

/** 角色资料保存（名称、编码、状态）；配置权限走 saveRolePermissions，分别校验 */
export function saveRole(fields: RoleFields, id?: string) {
  return sendJson<ManagedRole>(id ? `${rolesUrl}/${id}` : rolesUrl, id ? 'PATCH' : 'POST', fields)
}

export function saveRolePermissions(id: string, permissions: Permission[]) {
  return sendJson<ManagedRole>(`${rolesUrl}/${id}/permissions`, 'PATCH', { permissions })
}

/** 启停角色（停用不清空原授权） */
export function updateRoleStatus(id: string, status: RoleFields['status']) {
  return sendJson<ManagedRole>(`${rolesUrl}/${id}`, 'PATCH', { status })
}

export function deleteRole(id: string) {
  return apiRequest<{ id: string }>(`${rolesUrl}/${id}`, { method: 'DELETE' })
}
