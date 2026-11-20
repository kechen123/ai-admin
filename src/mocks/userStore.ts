import { createDemoStore } from './demoStore'
import type { ManagedUser } from '../pages/users/usersApi'
import { departmentIdByName } from './departmentSeed'
import { userSeed } from './userSeed'

/**
 * 用户共享 Store（会话身份、用户管理、角色成员与部门关联共用同一份存储）。
 * 读取入口统一做旧数据兼容：v1 本地数据缺少的新字段按需回填
 * （departmentId 按 v1 部门名称映射、roleIds 缺省为空），
 * 保留原记录 ID、既有字段和用户的本地修改。
 */
const store = createDemoStore('users', userSeed)

interface LegacyUser extends Partial<ManagedUser> {
  id: string
  name: string
  updatedAt: string
  /** v1 字段：部门名称 */
  department?: string
}

function normalizeUser(row: ManagedUser): ManagedUser {
  const legacy = row as unknown as LegacyUser
  const departmentId = typeof legacy.departmentId === 'string' && legacy.departmentId
    ? legacy.departmentId
    : (typeof legacy.department === 'string' ? departmentIdByName[legacy.department] ?? '' : '')
  return {
    ...row,
    departmentId,
    roleIds: Array.isArray(legacy.roleIds) ? legacy.roleIds.filter((id) => typeof id === 'string') : [],
  }
}

export function readUsers(): ManagedUser[] {
  return store.read().map(normalizeUser)
}

export function writeUsers(rows: ManagedUser[]) {
  store.write(rows.map(normalizeUser))
}

export function mutateUsers(operation: () => Response | Promise<Response>) {
  return store.mutate(operation)
}

export function resetUsersStore() {
  return store.reset()
}

export function removeUser(id: string, missingMessage: string) {
  return store.remove(id, missingMessage)
}

export const usersStore = store
