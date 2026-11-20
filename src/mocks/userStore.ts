import { createDemoStore } from './demoStore'
import type { ManagedUser } from '../pages/users/usersApi'
import { userSeed } from './userSeed'

/**
 * 用户共享 Store（会话身份、用户管理与角色成员查询共用同一份存储）。
 * 读取入口统一做旧数据兼容：v1 本地数据缺少的新字段按需回填默认值，
 * 保留原记录 ID、既有字段和用户的本地修改。
 */
const store = createDemoStore('users', userSeed)

function normalizeUser(row: ManagedUser): ManagedUser {
  return {
    ...row,
    roleIds: Array.isArray(row.roleIds) ? row.roleIds.filter((id) => typeof id === 'string') : [],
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
