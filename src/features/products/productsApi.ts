import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { productsUrl } from './productModel'
import type { ManagedProduct, ProductFields } from './productModel'

export function fetchProducts(query: ListQuery & { category: string }, signal: AbortSignal) {
  return apiRequest<ListResult<ManagedProduct>>(`${productsUrl}?${listSearchParams(query)}`, { signal })
}

export function fetchProduct(id: string, signal: AbortSignal) {
  return apiRequest<ManagedProduct>(`${productsUrl}/${encodeURIComponent(id)}`, { signal })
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
