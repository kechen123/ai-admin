import { apiRequest, sendJson } from '../../../app/apiClient'
import { listSearchParams } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'
import { allPermissions, isPermission } from '../../../app/permissions'
import type { Permission } from '../../../app/permissions'

/**
 * 角色管理的数据模型与纯校验（Mock 与页面共用）。
 * 角色使用稳定 ID；权限值必须来自统一权限目录。
 */

export const rolesUrl = '/api/demo/roles'
export const roleStatusLabels = { active: '启用', inactive: '停用' } as const

/** 内置管理员角色：锁定完全授权，不可删除、停用或修改权限 */
export const adminRoleId = 'role-admin'

export function isLockedRole(id: string) {
  return id === adminRoleId
}

export interface RoleFields {
  name: string
  /** 角色唯一编码 */
  code: string
  status: keyof typeof roleStatusLabels
  permissions: Permission[]
}

export interface ManagedRole extends RoleFields {
  id: string
  updatedAt: string
}

/**
 * 纯校验：规范化角色权限集合。
 * 只接受权限目录内的值，去重并按目录顺序稳定排序；混入非法值时返回 null。
 */
export function normalizeRolePermissions(values: unknown): Permission[] | null {
  if (!Array.isArray(values)) return null
  const picked = new Set<string>()
  for (const value of values) {
    if (!isPermission(value)) return null
    picked.add(value)
  }
  return allPermissions.filter((permission) => picked.has(permission))
}

/** 表单角色编码校验：2–30 个字母、数字、连字符或下划线 */
export function validRoleCode(value: string) {
  return /^[a-zA-Z0-9_-]{2,30}$/.test(value.trim())
}

/** 角色列表行：成员数由 Handler 依据最新用户关联计算 */
export interface RoleRow extends ManagedRole {
  memberCount: number
}

/** 角色成员（来自真实用户关联，不暴露联系方式等信息） */
export interface RoleMember {
  id: string
  name: string
  status: 'active' | 'inactive'
}

export const memberStatusLabels = { active: '启用', inactive: '停用' } as const

export function fetchRoles(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<RoleRow>>(`${rolesUrl}?${listSearchParams(query)}`, { signal })
}

export function fetchRoleMembers(id: string, signal: AbortSignal) {
  return apiRequest<{ members: RoleMember[] }>(`${rolesUrl}/${id}/members`, { signal })
}

/** 用户表单所需的最小角色选项数据（分配角色独立授权） */
export interface RoleOption {
  id: string
  name: string
  status: keyof typeof roleStatusLabels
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
