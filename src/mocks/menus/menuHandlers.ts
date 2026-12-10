import { http, HttpResponse } from 'msw'
import { readListQuery } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { buildTree, checkParent } from '@/shared/lib/hierarchy'
import { isPermission } from '@/app/auth/permissions'
import { appRoutes } from '@/app/routing/routeRegistry'
import { isMenuIcon, menusUrl } from '@/features/system/menus/menuModel'
import type { ManagedMenu, MenuFields, MenuNodeType, MenuRow, MenuTreeRow } from '@/features/system/menus/menuModel'
import { requirePermission } from '@/mocks/auth/authGuard'
import { demoList, mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { menusStore } from './menuStore'
import { guardedWrite } from '@/mocks/logs/operationLog'
import type { OperationAction } from '@/features/system/logs/logModel'
import type { WriteOutcome } from '@/mocks/logs/operationLog'

const missing = '该菜单已不存在。'
const hasChildren = '该菜单下仍有子项，请先调整子项。'

const registeredRouteIds: ReadonlySet<string> = new Set(appRoutes.map((route) => route.id))

function toRow(menu: ManagedMenu): MenuRow {
  const parentName = menusStore.read().find((entry) => entry.id === menu.parentId)?.name ?? null
  return { ...menu, parentName }
}

function matchesMenu(menu: ManagedMenu, query: ListQuery): boolean {
  const keyword = query.keyword.toLowerCase()
  const state = menu.visible ? 'show' : 'hidden'
  return (query.status === 'all' || state === query.status) &&
    (menu.name.toLowerCase().includes(keyword) || (menu.routeId ?? '').toLowerCase().includes(keyword))
}

/** 保留命中的节点及其祖先，筛选后仍可定位到实际分组。 */
function filterMenuTree(nodes: MenuTreeRow[], query: ListQuery): MenuTreeRow[] {
  return nodes.flatMap((node) => {
    const children = filterMenuTree(node.children, query)
    return children.length || matchesMenu(node, query) ? [{ ...node, children }] : []
  })
}

/**
 * 菜单写入：名称（同级唯一）、类型、白名单图标、上级、排序、显示状态与可见权限。
 * 校验标识冲突（同级重名）、重复路由、缺失父级、非法层级（页面链接不能含子项 / 不能挂在页面下）与循环。
 */
async function writeMenu(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<MenuFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的菜单配置。'), target: id ?? '' }
  }
  const rows = menusStore.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const type = fields.type
  const icon = typeof fields.icon === 'string' ? fields.icon.trim() : ''
  const parentId = fields.parentId ?? null
  const { sortOrder, visible } = fields
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 2 || name.length > 30) return fail(mockError('菜单名称须为 2–30 个字符。', 400, 'name'))
  if (type !== 'group' && type !== 'page') return fail(mockError('请选择菜单类型。', 400, 'type'))
  if (!isMenuIcon(icon)) return fail(mockError('请选择白名单内的图标。', 400, 'icon'))
  if (typeof sortOrder !== 'number' || !Number.isSafeInteger(sortOrder)) {
    return fail(mockError('排序值须为安全范围内的整数。', 400, 'sortOrder'))
  }
  if (typeof visible !== 'boolean') return fail(mockError('请选择显示状态。', 400, 'visible'))
  if (fields.permission !== null && fields.permission !== undefined && !isPermission(fields.permission)) {
    return fail(mockError('请选择来自权限目录的有效权限。', 400, 'permission'))
  }

  // 同级名称唯一（菜单标识冲突）
  const siblingConflict = rows.some((row) =>
    row.id !== id && row.parentId === parentId && row.name === name)
  if (siblingConflict) return fail(mockError('同级下已存在相同名称的菜单。', 409, 'name'))

  // 页面链接：只可选已注册路由，且不能重复占用
  const routeId = type === 'page' ? (typeof fields.routeId === 'string' ? fields.routeId.trim() : '') : null
  if (type === 'page') {
    if (!routeId || !registeredRouteIds.has(routeId)) {
      return fail(mockError('请选择已注册的路由。', 400, 'routeId'))
    }
    if (rows.some((row) => row.id !== id && row.type === 'page' && row.routeId === routeId)) {
      return fail(mockError('该路由已被其他菜单使用。', 409, 'routeId'))
    }
  }

  // 非法层级与循环：上级必须是分组或根；不能选择自身、后代或页面链接
  const parentCheck = checkParent(rows, id, parentId)
  if (parentCheck === 'missing') return fail(mockError('上级菜单不存在。', 400, 'parentId'))
  if (parentCheck !== 'ok') return fail(mockError('不能选择自身或其子菜单作为上级。', 400, 'parentId'))
  if (parentId !== null) {
    const parent = rows.find((row) => row.id === parentId)
    if (parent?.type === 'page') return fail(mockError('页面链接不能包含子项，请选择分组作为上级。', 400, 'parentId'))
  }
  if (type === 'page' && rows.some((row) => row.parentId === id)) {
    return fail(mockError('该分组下仍有子项，不能改为页面链接。', 400, 'type'))
  }

  const menu = {
    id: id ?? crypto.randomUUID(),
    name,
    type: type as MenuNodeType,
    routeId,
    icon,
    parentId,
    sortOrder,
    visible,
    permission: fields.permission ?? null,
    updatedAt: new Date().toISOString(),
  }
  menusStore.write([menu, ...rows.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(toRow(menu), { status: current ? 200 : 201 }), target: name }
}

export const menuHandlers = [
  // 菜单树（侧栏与菜单管理读取同一份持久化数据）：登录即可读取，显示按会话权限收口
  http.get(menusUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request)
    if (!denied.ok) return denied.response
    return HttpResponse.json({ menus: menusStore.read() })
  })),
  // 管理页列表（完整列表授权与导航读取分开）
  http.get(`${menusUrl}/rows`, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'menus:view')
    if (!denied.ok) return denied.response
    return demoList(request, menusStore.read().map(toRow), matchesMenu, {
      name: (menu) => menu.name, type: (menu) => menu.type,
      sortOrder: (menu) => menu.sortOrder, visible: (menu) => (menu.visible ? '显示' : '隐藏'),
    })
  })),
  // 树表按一级分支分页，避免同一分组的子菜单被拆到其他页。
  http.get(`${menusUrl}/tree`, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'menus:view')
    if (!denied.ok) return denied.response
    const query = readListQuery(new URL(request.url).searchParams)
    if (query.scenario === 'error') return mockError('演示列表请求失败。', 503)

    const tree = query.scenario === 'empty' ? [] : buildTree(menusStore.read())
    const matching = query.keyword || query.status !== 'all' ? filterMenuTree(tree, query) : tree
    const total = matching.length
    const page = Math.min(query.page, Math.max(1, Math.ceil(total / query.pageSize)))
    const start = (page - 1) * query.pageSize
    return HttpResponse.json<ListResult<MenuTreeRow>>({ rows: matching.slice(start, start + query.pageSize), total, page })
  })),
  http.post(menusUrl, ({ request }) => menusStore.mutate(() => guardedWrite(
    request, { module: '菜单', action: 'create', permission: 'menus:create' },
    () => writeMenu(request),
  ))),
  http.patch(`${menusUrl}/:id`, ({ request, params }) => menusStore.mutate(async () => {
    const peek = await request.clone().json().catch(() => null) as Partial<MenuFields> | null
    const visibleOnly = peek !== null && typeof peek === 'object' && !Array.isArray(peek)
      && Object.keys(peek).length === 1 && typeof peek.visible === 'boolean'
    const action: OperationAction = visibleOnly ? 'config' : 'update'
    return guardedWrite(
      request, { module: '菜单', action, permission: 'menus:update' },
      () => writeMenu(request, String(params.id)),
    )
  })),
  http.delete(`${menusUrl}/:id`, ({ request, params }) => menusStore.mutate(() => guardedWrite(
    request, { module: '菜单', action: 'delete', permission: 'menus:delete' },
    () => {
      const id = String(params.id)
      const rows = menusStore.read()
      const current = rows.find((row) => row.id === id)
      if (!current) return { response: mockError(missing, 404), target: id }
      // 删除有子项的分组前先调整子项
      if (rows.some((row) => row.parentId === id)) {
        return { response: mockError(hasChildren, 409), target: current.name }
      }
      menusStore.write(rows.filter((row) => row.id !== id))
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
