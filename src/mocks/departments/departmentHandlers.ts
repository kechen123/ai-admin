import { http, HttpResponse } from 'msw'
import { checkParent, collectSubtreeIds } from '@/shared/lib/hierarchy'
import { departmentsUrl } from '@/features/system/departments/departmentModel'
import type { DepartmentFields, DepartmentOption, DepartmentRow, ManagedDepartment } from '@/features/system/departments/departmentModel'
import { requireAnyPermission, requirePermission } from '@/mocks/auth/authGuard'
import { demoList, mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { departmentsStore } from './departmentStore'
import { guardedWrite } from '@/mocks/logs/operationLog'
import type { OperationAction } from '@/features/system/logs/logModel'
import type { WriteOutcome } from '@/mocks/logs/operationLog'
import { readUsers } from '@/mocks/users/userStore'

const missing = '该部门已不存在。'
const hasChildren = '该部门仍有子部门，请先移除或调整子部门。'
const hasMembers = '该部门仍有用户关联，请先调整用户的部门分配。'

function toRow(department: ManagedDepartment, byId: Map<string, ManagedDepartment>): DepartmentRow {
  const parent = department.parentId === null ? undefined : byId.get(department.parentId)
  return { ...department, parentName: parent?.name ?? null }
}

/** 部门写入：名称、唯一编码、上级、负责人、联系方式、排序、状态；基于最新存储校验层级 */
async function writeDepartment(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<DepartmentFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的部门资料。'), target: id ?? '' }
  }
  const rows = departmentsStore.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const parentId = fields.parentId ?? null
  const leader = typeof fields.leader === 'string' ? fields.leader.trim() : ''
  const contact = typeof fields.contact === 'string' ? fields.contact.trim() : ''
  const { sortOrder, status } = fields
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 2 || name.length > 30) return fail(mockError('部门名称须为 2–30 个字符。', 400, 'name'))
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(code)) return fail(mockError('部门编码须为 2–30 个字母、数字、连字符或下划线。', 400, 'code'))
  if (parentId !== null && typeof parentId !== 'string') return fail(mockError('请选择有效的上级部门。', 400, 'parentId'))
  if (leader.length > 30) return fail(mockError('负责人最多 30 个字符。', 400, 'leader'))
  if (contact.length > 60) return fail(mockError('联系方式最多 60 个字符。', 400, 'contact'))
  if (typeof sortOrder !== 'number' || !Number.isSafeInteger(sortOrder)) {
    return fail(mockError('排序值须为安全范围内的整数。', 400, 'sortOrder'))
  }
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (rows.some((row) => row.id !== id && row.code.toLowerCase() === code.toLowerCase())) {
    return fail(mockError('该编码已被其他部门使用。', 409, 'code'))
  }
  const parentCheck = checkParent(rows, id, parentId)
  if (parentCheck === 'missing') return fail(mockError('上级部门不存在。', 400, 'parentId'))
  if (parentCheck !== 'ok') return fail(mockError('不能选择自身或其子部门作为上级。', 400, 'parentId'))

  const department: ManagedDepartment = {
    id: id ?? crypto.randomUUID(), name, code, parentId, leader, contact, sortOrder, status,
    updatedAt: new Date().toISOString(),
  }
  departmentsStore.write([department, ...rows.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(department, { status: current ? 200 : 201 }), target: name }
}

export const departmentHandlers = [
  http.get(departmentsUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'departments:view')
    if (!denied.ok) return denied.response
    const rows = departmentsStore.read()
    const byId = new Map(rows.map((row) => [row.id, row]))
    const nodeId = new URL(request.url).searchParams.get('nodeId')?.trim()
    const scope = nodeId && nodeId !== 'all' ? collectSubtreeIds(rows, nodeId) : null
    return demoList(request, rows.map((row) => toRow(row, byId)), (department, query) => {
      const keyword = query.keyword.toLowerCase()
      return (!scope || scope.has(department.id)) &&
        (query.status === 'all' || department.status === query.status) &&
        (department.name.toLowerCase().includes(keyword) || department.code.toLowerCase().includes(keyword))
    }, {
      name: (department) => department.name, code: (department) => department.code,
      leader: (department) => department.leader, sortOrder: (department) => department.sortOrder,
      status: (department) => department.status,
    })
  })),
  http.get(`${departmentsUrl}/tree`, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'departments:view')
    if (!denied.ok) return denied.response
    return HttpResponse.json({ departments: departmentsStore.read() })
  })),
  // 用户表单所需的最小选项数据：与管理页完整列表分别授权
  http.get(`${departmentsUrl}/options`, ({ request }) => withDemoDelay(() => {
    const denied = requireAnyPermission(request, ['users:create', 'users:update'])
    if (!denied.ok) return denied.response
    const options: DepartmentOption[] = departmentsStore.read()
      .map((department) => ({ id: department.id, name: department.name, status: department.status }))
    return HttpResponse.json({ departments: options })
  })),
  http.post(departmentsUrl, ({ request }) => departmentsStore.mutate(() => guardedWrite(
    request, { module: '部门', action: 'create', permission: 'departments:create' },
    () => writeDepartment(request),
  ))),
  http.patch(`${departmentsUrl}/:id`, ({ request, params }) => departmentsStore.mutate(async () => {
    const peek = await request.clone().json().catch(() => null) as Partial<DepartmentFields> | null
    const statusOnly = peek !== null && typeof peek === 'object' && !Array.isArray(peek)
      && Object.keys(peek).length === 1 && typeof peek.status === 'string'
    const action: OperationAction = statusOnly ? (peek.status === 'active' ? 'enable' : 'disable') : 'update'
    return guardedWrite(
      request, { module: '部门', action, permission: 'departments:update' },
      () => writeDepartment(request, String(params.id)),
    )
  })),
  // 删除前基于最新数据检查子部门与用户关联，反馈具体原因
  http.delete(`${departmentsUrl}/:id`, ({ request, params }) => departmentsStore.mutate(() => guardedWrite(
    request, { module: '部门', action: 'delete', permission: 'departments:delete' },
    () => {
      const id = String(params.id)
      const rows = departmentsStore.read()
      const current = rows.find((row) => row.id === id)
      if (!current) return { response: mockError(missing, 404), target: id }
      if (rows.some((row) => row.parentId === id)) {
        return { response: mockError(hasChildren, 409), target: current.name }
      }
      // 同一关联校验边界检查最新用户数据，避免删除后产生悬空引用
      const member = readUsers().find((user) => user.departmentId === id)
      if (member) return { response: mockError(hasMembers, 409), target: current.name }
      departmentsStore.write(rows.filter((row) => row.id !== id))
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
