import { http, HttpResponse } from 'msw'
import { productCategories, productsUrl, validPrice, validStock } from '../pages/products/productsApi'
import type { ManagedProduct, ProductFields } from '../pages/products/productsApi'
import { requirePermission } from './authGuard'
import { createDemoStore, demoList, mockError, withDemoDelay } from './demoStore'
import { guardedWrite } from './operationLog'
import type { WriteOutcome } from './operationLog'
import { productSeed } from './productSeed'

const store = createDemoStore('products', productSeed)
const missing = '该商品已不存在。'

async function writeProduct(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<ProductFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的商品资料。'), target: id ?? '' }
  }
  const products = store.read()
  const current = products.find((product) => product.id === id)
  if (id && !current) return { response: mockError(missing, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const sku = typeof fields.sku === 'string' ? fields.sku.trim() : ''
  const category = productCategories.find((value) => value === fields.category)
  const { price, stock, status } = fields
  const notes = typeof fields.notes === 'string' ? fields.notes.trim() : ''
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 2 || name.length > 80) return fail(mockError('商品名称须为 2–80 个字符。', 400, 'name'))
  if (!sku) return fail(mockError('请输入 SKU。', 400, 'sku'))
  if (!category) return fail(mockError('请选择分类。', 400, 'category'))
  if (typeof price !== 'number' || !validPrice(String(price))) return fail(mockError('请输入非负售价，最多保留两位小数。', 400, 'price'))
  if (typeof stock !== 'number' || !validStock(String(stock))) return fail(mockError('请输入非负整数库存。', 400, 'stock'))
  if (status !== 'listed' && status !== 'unlisted') return fail(mockError('请选择上下架状态。', 400, 'status'))
  if (products.some((product) => product.id !== id && product.sku.toLowerCase() === sku.toLowerCase())) {
    return fail(mockError('该 SKU 已被其他商品使用。', 409, 'sku'))
  }

  const product: ManagedProduct = {
    id: id ?? crypto.randomUUID(), name, sku, category, price, stock, status, notes,
    updatedAt: new Date().toISOString(),
  }
  store.write([product, ...products.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(product, { status: current ? 200 : 201 }), target: name }
}

async function batchStatus(request: Request): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as { ids?: unknown; status?: unknown } | null
  const status = body?.status
  if (!Array.isArray(body?.ids) || body.ids.length === 0 || body.ids.some((id) => typeof id !== 'string' || !id) ||
      (status !== 'listed' && status !== 'unlisted')) {
    return { response: mockError('请选择商品和有效的上下架状态。'), target: '' }
  }

  const ids = new Set(body.ids)
  const products = store.read()
  const matched = products.filter((product) => ids.has(product.id))
  if (matched.length !== ids.size) {
    return { response: mockError('部分商品已不存在，本次状态未修改。请重试。', 409), target: `${ids.size} 件商品` }
  }

  const updatedAt = new Date().toISOString()
  store.write(products.map((product) => ids.has(product.id) && product.status !== status
    ? { ...product, status, updatedAt }
    : product))
  return { response: HttpResponse.json({ count: ids.size }), target: `${ids.size} 件商品` }
}

export const productHandlers = [
  http.get(productsUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'products:view')
    if (!denied.ok) return denied.response
    return demoList(request, store.read(), (product, query, params) => {
      const category = params.get('category') ?? 'all'
      const keyword = query.keyword.toLowerCase()
      return (query.status === 'all' || product.status === query.status) &&
        (category === 'all' || product.category === category) &&
        (product.name.toLowerCase().includes(keyword) || product.sku.toLowerCase().includes(keyword))
    }, { name: (product) => product.name, sku: (product) => product.sku, category: (product) => product.category,
      price: (product) => product.price, stock: (product) => product.stock, status: (product) => product.status })
  })),
  http.post(productsUrl, ({ request }) => store.mutate(() => guardedWrite(
    request, { module: '商品', action: 'create', permission: 'products:create' },
    () => writeProduct(request),
  ))),
  http.post(`${productsUrl}/reset`, ({ request }) => store.mutate(() => guardedWrite(
    request, { module: '商品', action: 'reset', permission: 'products:reset' },
    () => ({ response: store.reset(), target: '全部商品' }),
  ))),
  http.patch(`${productsUrl}/batch-status`, ({ request }) => store.mutate(() => guardedWrite(
    request, { module: '商品', action: 'batch', permission: 'products:update' },
    () => batchStatus(request),
  ))),
  http.patch(`${productsUrl}/:id`, ({ request, params }) => store.mutate(() => guardedWrite(
    request, { module: '商品', action: 'update', permission: 'products:update' },
    () => writeProduct(request, String(params.id)),
  ))),
  http.delete(`${productsUrl}/:id`, ({ request, params }) => store.mutate(() => guardedWrite(
    request, { module: '商品', action: 'delete', permission: 'products:delete' },
    () => {
      const id = String(params.id)
      const products = store.read()
      const current = products.find((product) => product.id === id)
      if (!current) return { response: mockError(missing, 404), target: id }
      store.write(products.filter((product) => product.id !== id))
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
