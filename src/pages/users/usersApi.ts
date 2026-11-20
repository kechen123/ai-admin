import { apiRequest, sendJson } from '../../app/apiClient'
import { listSearchParams } from '../../app/demoList'
import type { ListQuery, ListResult } from '../../app/demoList'

export const usersUrl = '/api/demo/users'
export const userDepartments = ['产品设计', '工程研发', '客户运营', '组织行政'] as const
export const userStatusLabels = { active: '启用', inactive: '停用' } as const

export interface UserFields {
  name: string
  email: string
  department: (typeof userDepartments)[number]
  status: keyof typeof userStatusLabels
  notes: string
}

export interface ManagedUser extends UserFields {
  id: string
  updatedAt: string
  /** 关联角色的稳定 ID（启用角色授权的并集决定有效权限） */
  roleIds: string[]
}

/** 用户写入请求体：编辑资料时可附带角色关联（分配角色单独校验权限） */
export type UserWriteFields = Partial<UserFields> & { roleIds?: string[] }

export function fetchUsers(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<ManagedUser>>(`${usersUrl}?${listSearchParams(query)}`, { signal })
}

export function saveUser(fields: UserFields, id?: string) {
  return sendJson<ManagedUser>(id ? `${usersUrl}/${id}` : usersUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteUser(id: string) {
  return apiRequest<{ id: string }>(`${usersUrl}/${id}`, { method: 'DELETE' })
}

export function resetUsers() {
  return sendJson<{ total: number }>(`${usersUrl}/reset`, 'POST')
}
