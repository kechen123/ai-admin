import { http, HttpResponse } from 'msw'
import { adminRoleId, isLockedRole, normalizeRolePermissions, rolesUrl } from '@/features/system/roles/roleModel'
import type { ManagedRole, RoleFields, RoleMember, RoleRow } from '@/features/system/roles/roleModel'
import { requireAnyPermission, requirePermission } from '@/mocks/auth/authGuard'
import { demoList, mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { guardedWrite } from '@/mocks/logs/operationLog'
import type { OperationAction } from '@/features/system/logs/logModel'
import type { WriteOutcome } from '@/mocks/logs/operationLog'
import { rolesStore } from './roleStore'
import { announceSessionChange } from '@/mocks/auth/sessionRefresh'
import { readUsers } from '@/mocks/users/userStore'

const missing = '该角色已不存在。'
const referenced = '该角色仍有用户引用，请先移除关联用户或停用该角色。'

function toRow(role: ManagedRole, users: ReturnType<typeof readUsers>): RoleRow {
  return { ...role, memberCount: users.filter((user) => user.roleIds.includes(role.id)).length }
}

/** 角色资料写入（与权限配置分别校验）：名称、唯一编码、状态；内置角色不能停用 */
async function writeRole(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<RoleFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的角色资料。'), target: id ?? '' }
  }
  const roles = rolesStore.read()
  const current = roles.find((role) => role.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const status = fields.status
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 2 || name.length > 30) return fail(mockError('角色名称须为 2–30 个字符。', 400, 'name'))
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(code)) return fail(mockError('角色编码须为 2–30 个字母、数字、连字符或下划线。', 400, 'code'))
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (roles.some((role) => role.id !== id && role.code.toLowerCase() === code.toLowerCase())) {
    return fail(mockError('该编码已被其他角色使用。', 409, 'code'))
  }
  if (id && isLockedRole(id) && status !== 'active') {
    return fail(mockError('内置管理员角色不能停用。', 400, 'status'))
  }

  const role: ManagedRole = {
    id: id ?? crypto.randomUUID(), name, code, status,
    permissions: current?.permissions ?? [],
    updatedAt: new Date().toISOString(),
  }
  rolesStore.write([role, ...roles.filter((entry) => entry.id !== id)])
  announceSessionChange()
  return { response: HttpResponse.json(role, { status: current ? 200 : 201 }), target: name }
}

/** 权限配置写入（与资料分别校验）：权限值必须来自统一目录；内置角色授权锁定 */
async function writeRolePermissions(request: Request, id: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as { permissions?: unknown } | null
  const roles = rolesStore.read()
  const current = roles.find((role) => role.id === id)
  const target = current?.name ?? id
  if (!current) return { response: mockError(missing, 404), target }
  const permissions = normalizeRolePermissions(body?.permissions)
  if (permissions === null) return { response: mockError('请配置来自权限目录的有效权限。', 400, 'permissions'), target }
  if (isLockedRole(id)) {
    return { response: mockError('内置管理员角色的授权不可修改。', 400, 'permissions'), target }
  }
  const role: ManagedRole = { ...current, permissions, updatedAt: new Date().toISOString() }
  rolesStore.write([role, ...roles.filter((entry) => entry.id !== id)])
  announceSessionChange()
  return { response: HttpResponse.json(role), target }
}

export const roleHandlers = [
  http.get(rolesUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'roles:view')
    if (!denied.ok) return denied.response
    const users = readUsers()
    return demoList(request, rolesStore.read().map((role) => toRow(role, users)), (role, query) => {
      const keyword = query.keyword.toLowerCase()
      return (query.status === 'all' || role.status === query.status) &&
        (role.name.toLowerCase().includes(keyword) || role.code.toLowerCase().includes(keyword))
    }, {
      name: (role) => role.name, code: (role) => role.code,
      status: (role) => role.status, memberCount: (role) => role.memberCount,
    })
  })),
  // 角色成员：从真实用户关联查询（不暴露邮箱、联系方式等）
  http.get(`${rolesUrl}/:id/members`, ({ request, params }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'roles:view')
    if (!denied.ok) return denied.response
    const id = String(params.id)
    const role = rolesStore.read().find((entry) => entry.id === id)
    if (!role) return mockError(missing, 404)
    const members: RoleMember[] = readUsers()
      .filter((user) => user.roleIds.includes(id))
      .map((user) => ({ id: user.id, name: user.name, status: user.status }))
    return HttpResponse.json({ members })
  })),
  // 用户表单所需的最小角色选项数据：独立授权（分配角色），与管理页完整列表分开
  http.get(`${rolesUrl}/options`, ({ request }) => withDemoDelay(() => {
    const denied = requireAnyPermission(request, ['users:assign'])
    if (!denied.ok) return denied.response
    const options = rolesStore.read()
      .map((role) => ({ id: role.id, name: role.name, status: role.status }))
    return HttpResponse.json({ roles: options })
  })),
  http.post(rolesUrl, ({ request }) => rolesStore.mutate(() => guardedWrite(
    request, { module: '角色', action: 'create', permission: 'roles:create' },
    () => writeRole(request),
  ))),
  // 权限配置独立授权（roles:grant）：与资料编辑分开校验、分开记录
  http.patch(`${rolesUrl}/:id/permissions`, ({ request, params }) => rolesStore.mutate(() => guardedWrite(
    request, { module: '角色', action: 'grant' satisfies OperationAction, permission: 'roles:grant' },
    () => writeRolePermissions(request, String(params.id)),
  ))),
  http.patch(`${rolesUrl}/:id`, ({ request, params }) => rolesStore.mutate(async () => {
    // 仅状态变化时按启用 / 停用记录操作类型
    const peek = await request.clone().json().catch(() => null) as Partial<RoleFields> | null
    const statusOnly = peek !== null && typeof peek === 'object' && !Array.isArray(peek)
      && Object.keys(peek).length === 1 && typeof peek.status === 'string'
    const action: OperationAction = statusOnly ? (peek.status === 'active' ? 'enable' : 'disable') : 'update'
    return guardedWrite(
      request, { module: '角色', action, permission: 'roles:update' },
      () => writeRole(request, String(params.id)),
    )
  })),
  http.delete(`${rolesUrl}/:id`, ({ request, params }) => rolesStore.mutate(() => guardedWrite(
    request, { module: '角色', action: 'delete', permission: 'roles:delete' },
    () => {
      const id = String(params.id)
      const roles = rolesStore.read()
      const current = roles.find((role) => role.id === id)
      if (!current) return { response: mockError(missing, 404), target: id }
      if (isLockedRole(id) || id === adminRoleId) {
        return { response: mockError('内置管理员角色不能删除。', 400), target: current.name }
      }
      // 基于最新用户关联校验，防止删除仍被引用的角色
      if (readUsers().some((user) => user.roleIds.includes(id))) {
        return { response: mockError(referenced, 409), target: current.name }
      }
      rolesStore.write(roles.filter((role) => role.id !== id))
      announceSessionChange()
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
