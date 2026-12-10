import { associationWriteLock, createDemoStore } from '@/mocks/store/demoStore'
import type { ManagedUser } from '@/features/users/userModel'
import { adminRoleId } from '@/features/system/roles/roleModel'
import { demoAdminUserId } from '@/mocks/auth/authAccounts'
import { departmentIdByName } from '@/mocks/departments/departmentSeed'
import { userSeed } from './userSeed'

/**
 * 用户共享 Store（会话身份、用户管理、角色成员与部门关联共用同一份存储）。
 * 读取入口统一做旧数据兼容：v1 本地数据缺少的新字段按需回填
 * （departmentId 按 v1 部门名称映射；缺失 roleIds 的已知演示用户恢复默认角色关联），
 * 新版明确存储的空数组与用户资料保持不变，保留原记录 ID、既有字段和用户的本地修改。
 */
const store = createDemoStore('users', userSeed, associationWriteLock)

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
  // v1 记录缺失 roleIds：已知演示用户恢复种子默认关联，未知用户回退空关联；
  // 新版明确存储的数组（含空数组）原样保留
  const roleIds = Array.isArray(legacy.roleIds)
    ? legacy.roleIds.filter((id) => typeof id === 'string')
    : (userSeed.find((seed) => seed.id === row.id)?.roleIds ?? [])
  return { ...row, departmentId, roleIds }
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

/**
 * 恢复用户种子（恢复演示数据的写入内容）：
 * 保留现有角色、部门关联与明确存储的空数组；对缺失引用回退种子值，再缺失则置空；
 * 默认管理员始终保留管理员角色（与用户编辑时的保护一致）。
 */
export function restoreUserRows(
  existingById: ReadonlyMap<string, ManagedUser>,
  validRoleIds: ReadonlySet<string>,
  validDepartmentIds: ReadonlySet<string>,
): ManagedUser[] {
  return userSeed.map((seed) => {
    const existing = existingById.get(seed.id)
    const keptDepartment = existing?.departmentId && validDepartmentIds.has(existing.departmentId)
      ? existing.departmentId
      : seed.departmentId
    let roleIds = (existing?.roleIds ?? seed.roleIds).filter((roleId) => validRoleIds.has(roleId))
    if (seed.id === demoAdminUserId && !roleIds.includes(adminRoleId) && validRoleIds.has(adminRoleId)) {
      roleIds = [adminRoleId, ...roleIds]
    }
    return {
      ...seed,
      departmentId: validDepartmentIds.has(keptDepartment) ? keptDepartment : '',
      roleIds,
    }
  })
}

export const usersStore = store
