import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { categoriesUrl } from './categoryModel'
import type { CategoryFields, CategoryRow, ManagedCategory, TreeScenario } from './categoryModel'

export const categoryListKey = 'demo-categories'
export const categoryTreeKey = (scenario: TreeScenario) => [categoryListKey, 'tree', scenario]

export function fetchCategories(query: ListQuery & { nodeId: string }, signal: AbortSignal) {
  return apiRequest<ListResult<CategoryRow>>(`${categoriesUrl}?${listSearchParams(query)}`, { signal })
}

export function fetchCategory(id: string, signal: AbortSignal) {
  return apiRequest<CategoryRow>(`${categoriesUrl}/${encodeURIComponent(id)}`, { signal })
}

export function fetchCategoryTree(treeScenario: TreeScenario, signal: AbortSignal) {
  const suffix = treeScenario === 'error' ? '?treeScenario=error' : ''
  return apiRequest<{ categories: ManagedCategory[] }>(`${categoriesUrl}/tree${suffix}`, { signal })
}

export function saveCategory(fields: CategoryFields, id?: string) {
  return sendJson<ManagedCategory>(id ? `${categoriesUrl}/${id}` : categoriesUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteCategory(id: string) {
  return apiRequest<{ id: string }>(`${categoriesUrl}/${id}`, { method: 'DELETE' })
}
