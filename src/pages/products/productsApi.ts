import { apiRequest, sendJson } from '../../app/apiClient'
import { listSearchParams, readChoiceParam } from '../../app/demoList'
import type { ListQuery, ListResult } from '../../app/demoList'
import type { DirectoryConditions, DirectorySelectFilter } from '../directory/useDirectoryList'

export const productsUrl = '/api/demo/products'
export const productCategories = ['办公文具', '数码配件', '家居日用', '餐厨用品', '出行收纳', '桌面家具'] as const
export const productStatusLabels = { listed: '上架', unlisted: '下架' } as const
export const lowStockThreshold = 10

/** 商品分类下拉筛选：字段名、标签、选项和默认值都由商品模块提供，共享筛选栏只负责渲染 */
export const productCategorySelect: DirectorySelectFilter<'category'> = {
  param: 'category',
  label: '商品分类',
  allLabel: '全部分类',
  defaultValue: 'all',
  options: productCategories.map((value) => ({ value, label: value })),
}

/** 商品列表的额外 URL 条件 */
export const productConditions: DirectoryConditions<{ category: string }> = {
  defaults: { category: 'all' },
  parse: (params) => ({ category: readChoiceParam(params, 'category', ['all', ...productCategories], 'all') }),
}

export function validPrice(value: string) {
  return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) <= Number.MAX_SAFE_INTEGER / 100
}

export function validStock(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
}

export interface ProductFields {
  name: string
  sku: string
  category: (typeof productCategories)[number]
  price: number
  stock: number
  status: keyof typeof productStatusLabels
  notes: string
}

export interface ManagedProduct extends ProductFields {
  id: string
  updatedAt: string
}

export function fetchProducts(query: ListQuery & { category: string }, signal: AbortSignal) {
  return apiRequest<ListResult<ManagedProduct>>(`${productsUrl}?${listSearchParams(query)}`, { signal })
}

export function saveProduct(fields: ProductFields, id?: string) {
  return sendJson<ManagedProduct>(id ? `${productsUrl}/${id}` : productsUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteProduct(id: string) {
  return apiRequest<{ id: string }>(`${productsUrl}/${id}`, { method: 'DELETE' })
}

export function resetProducts() {
  return sendJson<{ total: number }>(`${productsUrl}/reset`, 'POST')
}

export function updateProductStatuses(ids: string[], status: ProductFields['status']) {
  return sendJson<{ count: number }>(`${productsUrl}/batch-status`, 'PATCH', { ids, status })
}
