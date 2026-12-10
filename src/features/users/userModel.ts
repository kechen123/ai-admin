import type { ListQuery } from '@/shared/query/listQuery'

export const usersUrl = '/api/demo/users'
export const userStatusLabels = { active: '启用', inactive: '停用' } as const

export interface UserFields {
  name: string
  email: string
  /** 关联部门的稳定 ID（显示名从部门记录取得；空串表示未分配） */
  departmentId: string
  status: keyof typeof userStatusLabels
  notes: string
  /** 关联角色的稳定 ID（启用角色授权的并集决定有效权限） */
  roleIds: string[]
}

/** 用户写入请求体：编辑资料时可附带关联（分配角色单独校验权限） */
export type UserWriteFields = Partial<UserFields>

export interface ManagedUser extends UserFields {
  id: string
  updatedAt: string
}

/** 列表行：部门与角色显示名由 Handler 依据最新记录计算 */
export interface UserRow extends ManagedUser {
  departmentName: string | null
  roleNames: string[]
}

export function matchesUserFilters(user: UserRow, query: Pick<ListQuery, 'keyword' | 'status'>) {
  const keyword = query.keyword.toLowerCase()
  return (query.status === 'all' || user.status === query.status) &&
    (user.name.toLowerCase().includes(keyword) || user.email.includes(keyword))
}
