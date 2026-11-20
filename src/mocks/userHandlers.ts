import { http, HttpResponse } from 'msw'
import { hasPermission } from '../app/permissions'
import { usersUrl } from '../pages/users/usersApi'
import type { ManagedUser, UserRow, UserWriteFields } from '../pages/users/usersApi'
import { adminRoleId } from '../pages/system/roles/rolesApi'
import { demoAdminUserId } from './authAccounts'
import { requirePermission } from './authGuard'
import { departmentsStore } from './departmentStore'
import { demoList, mockError, withDemoDelay } from './demoStore'
import { guardedWrite } from './operationLog'
import type { WriteOutcome } from './operationLog'
import { rolesStore } from './roleStore'
import type { DemoIdentity } from './sessionStore'
import { announceSessionChange } from './sessionRefresh'
import { readUsers, writeUsers, mutateUsers } from './userStore'
import { userSeed } from './userSeed'

const missing = '该用户已不存在。'

function toRow(user: ManagedUser): UserRow {
  const departmentName = departmentsStore.read().find((entry) => entry.id === user.departmentId)?.name ?? null
  const roles = rolesStore.read()
  const roleNames = user.roleIds
    .map((roleId) => roles.find((role) => role.id === roleId)?.name)
    .filter((name): name is string => Boolean(name))
  return { ...user, departmentName, roleNames }
}

/**
 * 写入前基于最新存储做权威校验：
 * - 资料校验（必填、格式、唯一邮箱）
 * - 部门关联：新增分配只允许启用部门；编辑其他字段时保留已有停用部门
 * - 分配角色独立校验（users:assign），防止仅有用户编辑权限的账号给自己或他人提权
 * - 默认管理员保护：不能停用、不能移除管理员角色
 */
async function writeUser(request: Request, identity: DemoIdentity, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as UserWriteFields | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的用户资料。'), target: id ?? '' }
  }
  const users = readUsers()
  const current = users.find((user) => user.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const email = typeof fields.email === 'string' ? fields.email.trim().toLowerCase() : ''
  const status = fields.status
  const notes = typeof fields.notes === 'string' ? fields.notes.trim() : ''
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 2 || name.length > 30) return fail(mockError('姓名须为 2–30 个字符。', 400, 'name'))
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return fail(mockError('请输入有效的邮箱地址。', 400, 'email'))
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (notes.length > 200) return fail(mockError('备注最多 200 个字符。', 400, 'notes'))
  if (users.some((user) => user.id !== id && user.email === email)) {
    return fail(mockError('该邮箱已被其他用户使用。', 409, 'email'))
  }

  // 部门关联：停用部门保留旧关联，新增分配只允许启用部门
  const departmentId = typeof fields.departmentId === 'string' ? fields.departmentId.trim() : ''
  if (!departmentId) return fail(mockError('请选择部门。', 400, 'departmentId'))
  const department = departmentsStore.read().find((entry) => entry.id === departmentId)
  if (!department) return fail(mockError('选择的部门不存在，请刷新后重试。', 400, 'departmentId'))
  if ((current?.departmentId ?? '') !== departmentId && department.status !== 'active') {
    return fail(mockError('该部门已停用，不能新增分配；请选择启用部门。', 400, 'departmentId'))
  }

  // 角色关联：未携带 roleIds 时保留原关联；携带且有变化时需要分配角色权限并校验角色存在
  const currentRoleIds = current?.roleIds ?? []
  let roleIds = currentRoleIds
  if (body.roleIds !== undefined) {
    const requested = Array.isArray(body.roleIds)
      ? [...new Set(body.roleIds.filter((value): value is string => typeof value === 'string'))]
      : null
    if (requested === null) return fail(mockError('请选择有效的角色。', 400, 'roleIds'))
    const unchanged = requested.length === currentRoleIds.length && requested.every((value) => currentRoleIds.includes(value))
    if (!unchanged) {
      if (!hasPermission(identity.permissions, 'users:assign')) {
        return fail(mockError('当前账号没有分配角色的权限。', 403))
      }
      const known = new Set(rolesStore.read().map((role) => role.id))
      if (requested.some((roleId) => !known.has(roleId))) {
        return fail(mockError('选择的角色不存在，请刷新后重试。', 400, 'roleIds'))
      }
      roleIds = requested
    }
  }

  if (id === demoAdminUserId) {
    if (status !== 'active') return fail(mockError('默认管理员账号不能停用。', 400, 'status'))
    if (!roleIds.includes(adminRoleId)) return fail(mockError('默认管理员账号必须保留管理员角色。', 400, 'roleIds'))
  }

  const user: ManagedUser = {
    id: id ?? crypto.randomUUID(), name, email, departmentId, status, notes, roleIds,
    updatedAt: new Date().toISOString(),
  }
  writeUsers([user, ...users.filter((entry) => entry.id !== id)])
  announceSessionChange()
  return { response: HttpResponse.json(toRow(user), { status: current ? 200 : 201 }), target: name }
}

export const userHandlers = [
  http.get(usersUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'users:view')
    if (!denied.ok) return denied.response
    return demoList(request, readUsers().map(toRow), (user, query) => {
      const keyword = query.keyword.toLowerCase()
      return (query.status === 'all' || user.status === query.status) &&
        (user.name.toLowerCase().includes(keyword) || user.email.includes(keyword))
    }, {
      name: (user) => user.name, email: (user) => user.email,
      departmentName: (user) => user.departmentName ?? '', status: (user) => user.status,
    })
  })),
  http.post(usersUrl, ({ request }) => mutateUsers(() => guardedWrite(
    request, { module: '用户', action: 'create', permission: 'users:create' },
    (identity) => writeUser(request, identity),
  ))),
  http.post(`${usersUrl}/reset`, ({ request }) => mutateUsers(() => guardedWrite(
    request, { module: '用户', action: 'reset', permission: 'users:reset' },
    () => {
      // 恢复用户种子时保留现有角色、部门配置；对缺失引用回退到种子值，再缺失则置空
      // （置空的部门可在用户编辑抽屉中重新分配）
      const existingById = new Map(readUsers().map((user) => [user.id, user]))
      const roleIds = new Set(rolesStore.read().map((role) => role.id))
      const departmentIds = new Set(departmentsStore.read().map((entry) => entry.id))
      const restored = userSeed.map((seed) => {
        const existing = existingById.get(seed.id)
        const keptDepartment = existing?.departmentId && departmentIds.has(existing.departmentId)
          ? existing.departmentId
          : seed.departmentId
        return {
          ...seed,
          departmentId: departmentIds.has(keptDepartment) ? keptDepartment : '',
          roleIds: (existing?.roleIds ?? seed.roleIds).filter((roleId) => roleIds.has(roleId)),
        }
      })
      writeUsers(restored)
      announceSessionChange()
      return { response: HttpResponse.json({ total: restored.length }), target: '全部用户' }
    },
  ))),
  http.patch(`${usersUrl}/:id`, ({ request, params }) => mutateUsers(() => guardedWrite(
    request, { module: '用户', action: 'update', permission: 'users:update' },
    (identity) => writeUser(request, identity, String(params.id)),
  ))),
  http.delete(`${usersUrl}/:id`, ({ request, params }) => mutateUsers(() => guardedWrite(
    request, { module: '用户', action: 'delete', permission: 'users:delete' },
    () => {
      const id = String(params.id)
      const users = readUsers()
      const current = users.find((user) => user.id === id)
      if (id === demoAdminUserId) {
        return { response: mockError('默认管理员账号不能删除。', 400), target: current?.name ?? id }
      }
      if (!current) return { response: mockError(missing, 404), target: id }
      writeUsers(users.filter((user) => user.id !== id))
      announceSessionChange()
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
