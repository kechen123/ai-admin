import { http, HttpResponse } from 'msw'
import { categoriesUrl } from '../pages/categories/categoriesApi'
import type { CategoryFields, CategoryRow, ManagedCategory } from '../pages/categories/categoriesApi'
import { checkParent, collectSubtreeIds } from '../pages/categories/categoryHierarchy'
import { createDemoStore, demoList, mockError, withDemoDelay } from './demoStore'
import { categorySeed } from './categorySeed'

const store = createDemoStore('categories', categorySeed)
const missing = '该分类已不存在。'
const hasChildren = '该分类仍有子分类，请先移除或调整子分类。'

function toRow(category: ManagedCategory, byId: Map<string, ManagedCategory>): CategoryRow {
  const parent = category.parentId === null ? undefined : byId.get(category.parentId)
  return { ...category, parentName: parent?.name ?? null }
}

/** 写入前基于最新存储做权威校验（唯一编码、层级、排序值），非法请求不写入任何数据 */
async function writeCategory(request: Request, id?: string) {
  const body = await request.json().catch(() => null) as Partial<CategoryFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) return mockError('请输入有效的分类资料。')
  const rows = store.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return mockError(missing, 404)

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const parentId = fields.parentId ?? null
  const { sortOrder, status } = fields
  if (!name) return mockError('请输入分类名称。', 400, 'name')
  if (!code) return mockError('请输入分类编码。', 400, 'code')
  if (parentId !== null && typeof parentId !== 'string') return mockError('请选择有效的上级分类。', 400, 'parentId')
  if (typeof sortOrder !== 'number' || !Number.isSafeInteger(sortOrder)) {
    return mockError('排序值须为安全范围内的整数。', 400, 'sortOrder')
  }
  if (status !== 'active' && status !== 'inactive') return mockError('请选择状态。', 400, 'status')
  if (rows.some((row) => row.id !== id && row.code.toLowerCase() === code.toLowerCase())) {
    return mockError('该编码已被其他分类使用。', 409, 'code')
  }
  const parentCheck = checkParent(rows, id, parentId)
  if (parentCheck === 'missing') return mockError('上级分类不存在。', 400, 'parentId')
  if (parentCheck !== 'ok') return mockError('不能选择自身或其子分类作为上级。', 400, 'parentId')

  const category: ManagedCategory = {
    id: id ?? crypto.randomUUID(), name, code, parentId, sortOrder, status,
    updatedAt: new Date().toISOString(),
  }
  store.write([category, ...rows.filter((entry) => entry.id !== id)])
  return HttpResponse.json(category, { status: current ? 200 : 201 })
}

export const categoryHandlers = [
  http.get(categoriesUrl, ({ request }) => withDemoDelay(() => {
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
    const scenario = new URL(request.url).searchParams.get('treeScenario')
    if (scenario === 'error') return mockError('分类树请求失败。', 503)
    return HttpResponse.json({ categories: store.read() })
  })),
  http.post(categoriesUrl, ({ request }) => store.mutate(() => writeCategory(request))),
  http.patch(`${categoriesUrl}/:id`, ({ request, params }) => store.mutate(() => writeCategory(request, String(params.id)))),
  // 删除前重新读取存储校验子分类，防止确认框打开期间数据变化
  http.delete(`${categoriesUrl}/:id`, ({ params }) => store.mutate(() => {
    const id = String(params.id)
    const rows = store.read()
    if (!rows.some((row) => row.id === id)) return mockError(missing, 404)
    if (rows.some((row) => row.parentId === id)) return mockError(hasChildren, 409)
    return store.remove(id, missing)
  })),
]
