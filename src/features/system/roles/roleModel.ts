import { allPermissions, isPermission } from '@/app/auth/permissions'
import type { Permission } from '@/app/auth/permissions'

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

/** 用户表单所需的最小角色选项数据（分配角色独立授权） */
export interface RoleOption {
  id: string
  name: string
  status: keyof typeof roleStatusLabels
}
