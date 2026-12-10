import { http, HttpResponse } from 'msw'
import { categoriesUrl } from '@/features/categories/categoryModel'
import type { CategoryFields, CategoryRow, ManagedCategory } from '@/features/categories/categoryModel'
import { checkParent, collectSubtreeIds } from '@/features/categories/categoryHierarchy'
import { requirePermission } from '@/mocks/auth/authGuard'
import { createDemoStore, demoList, mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { guardedWrite } from '@/mocks/logs/operationLog'
import type { WriteOutcome } from '@/mocks/logs/operationLog'
import { categorySeed } from './categorySeed'

const store = createDemoStore('categories', categorySeed)
const missing = '该分类已不存在。'
const hasChildren = '该分类仍有子分类，请先移除或调整子分类。'

function toRow(category: ManagedCategory, byId: Map<string, ManagedCategory>): CategoryRow {
  const parent = category.parentId === null ? undefined : byId.get(category.parentId)
  return { ...category, parentName: parent?.name ?? null }
}

/** 写入前基于最新存储做权威校验（唯一编码、层级、排序值），非法请求不写入任何数据 */
async function writeCategory(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<CategoryFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的分类资料。'), target: id ?? '' }
  }
  const rows = store.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const parentId = fields.parentId ?? null
  const { sortOrder, status } = fields
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (!name) return fail(mockError('请输入分类名称。', 400, 'name'))
  if (!code) return fail(mockError('请输入分类编码。', 400, 'code'))
  if (parentId !== null && typeof parentId !== 'string') return fail(mockError('请选择有效的上级分类。', 400, 'parentId'))
  if (typeof sortOrder !== 'number' || !Number.isSafeInteger(sortOrder)) {
    return fail(mockError('排序值须为安全范围内的整数。', 400, 'sortOrder'))
  }
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (rows.some((row) => row.id !== id && row.code.toLowerCase() === code.toLowerCase())) {
    return fail(mockError('该编码已被其他分类使用。', 409, 'code'))
  }
  const parentCheck = checkParent(rows, id, parentId)
  if (parentCheck === 'missing') return fail(mockError('上级分类不存在。', 400, 'parentId'))
  if (parentCheck !== 'ok') return fail(mockError('不能选择自身或其子分类作为上级。', 400, 'parentId'))

  const category: ManagedCategory = {
    id: id ?? crypto.randomUUID(), name, code, parentId, sortOrder, status,
    updatedAt: new Date().toISOString(),
  }
  store.write([category, ...rows.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(category, { status: current ? 200 : 201 }), target: name }
}

export const categoryHandlers = [
  http.get(categoriesUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'categories:view')
    if (!denied.ok) return denied.response
    const rows = store.read()
    const byId = new Map(rows.map((row) => [row.id, row]))
    const nodeId = new URL(request.url).searchParams.get('nodeId')?.trim()
    const scope = nodeId && nodeId !== 'all' ? collectSubtreeIds(rows, nodeId) : null
    return demoList(request, rows.map((row) => toRow(row, byId)), (category, query) => {
      const keyword = query.keyword.toLowerCase()
      return (!scope || scope.has(category.id)) &&
        (query.status === 'all' || category.status === query.status) &&
        (category.name.toLowerCase().includes(keyword) || category.code.toLowerCase().includes(keyword))
    }, {
      name: (category) => category.name, code: (category) => category.code,
      sortOrder: (category) => category.sortOrder, status: (category) => category.status,
    })
  })),
  // 树端点：全量数据（构树、父级名称与上级选择），不受列表搜索、分页和列表 scenario 影响；
  // 树的演示失败条件独立为 treeScenario=error
  http.get(`${categoriesUrl}/tree`, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'categories:view')
    if (!denied.ok) return denied.response
    const scenario = new URL(request.url).searchParams.get('treeScenario')
    if (scenario === 'error') return mockError('分类树请求失败。', 503)
    return HttpResponse.json({ categories: store.read() })
  })),
  http.get(`${categoriesUrl}/:id`, ({ request, params }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'categories:view')
    if (!denied.ok) return denied.response
    const byId = new Map(store.read().map((entry) => [entry.id, entry]))
    const category = byId.get(String(params.id))
    return category ? HttpResponse.json(toRow(category, byId)) : mockError(missing, 404)
  })),
  http.post(categoriesUrl, ({ request }) => store.mutate(() => guardedWrite(
    request, { module: '分类', action: 'create', permission: 'categories:create' },
    () => writeCategory(request),
  ))),
  http.patch(`${categoriesUrl}/:id`, ({ request, params }) => store.mutate(() => guardedWrite(
    request, { module: '分类', action: 'update', permission: 'categories:update' },
    () => writeCategory(request, String(params.id)),
  ))),
  // 删除前重新读取存储校验子分类，防止确认框打开期间数据变化
  http.delete(`${categoriesUrl}/:id`, ({ request, params }) => store.mutate(() => guardedWrite(
    request, { module: '分类', action: 'delete', permission: 'categories:delete' },
    () => {
      const id = String(params.id)
      const rows = store.read()
      const current = rows.find((row) => row.id === id)
      if (!current) return { response: mockError(missing, 404), target: id }
      if (rows.some((row) => row.parentId === id)) {
        return { response: mockError(hasChildren, 409), target: current.name }
      }
      return { response: store.remove(id, missing), target: current.name }
    },
  ))),
]
