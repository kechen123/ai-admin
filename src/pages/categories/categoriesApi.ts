import { apiRequest, sendJson } from '../../app/apiClient'
import { listSearchParams, readStringParam } from '../../app/demoList'
import type { ListQuery, ListResult } from '../../app/demoList'
import type { DirectoryConditions } from '../directory/useDirectoryList'

export const categoriesUrl = '/api/demo/categories'
export const categoryStatusLabels = { active: '启用', inactive: '停用' } as const
/** 根节点（无上级）在列表和编辑器中的统一占位文案 */
export const rootParentLabel = '无上级分类'

export interface CategoryFields {
  name: string
  code: string
  /** 上级分类 ID；根节点为 null */
  parentId: string | null
  sortOrder: number
  status: keyof typeof categoryStatusLabels
}

export interface ManagedCategory extends CategoryFields {
  id: string
  updatedAt: string
}

/** 列表行：上级分类名称由 Handler 依据最新存储计算，树请求失败时列表仍可独立显示 */
export interface CategoryRow extends ManagedCategory {
  parentName: string | null
}

/** 分类列表的额外 URL 条件：选中的树节点（该节点及全部后代） */
export const categoryConditions: DirectoryConditions<{ nodeId: string }> = {
  defaults: { nodeId: 'all' },
  parse: (params) => ({ nodeId: readStringParam(params, 'nodeId', 'all') }),
}

export function fetchCategories(query: ListQuery & { nodeId: string }, signal: AbortSignal) {
  return apiRequest<ListResult<CategoryRow>>(`${categoriesUrl}?${listSearchParams(query)}`, { signal })
}

export type TreeScenario = 'normal' | 'error'

/**
 * 树端点返回全量分类数据（构树、上级选择与父级名称推导用），与列表搜索、分页、
 * 列表 scenario 无关；树的演示失败条件独立为 treeScenario=error。
 */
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

/** 表单排序值校验：只接受安全范围内的整数，拒绝空串、小数、科学计数法和越界值 */
export function validSortOrder(value: string) {
  return /^-?\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value.trim()))
}
