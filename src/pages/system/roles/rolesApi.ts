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
