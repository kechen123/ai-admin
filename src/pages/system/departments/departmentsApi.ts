import { apiRequest, sendJson } from '../../../app/apiClient'
import { listSearchParams, readStringParam } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'
import type { DirectoryConditions } from '../../directory/useDirectoryList'

/**
 * 部门管理的数据模型（独立数据模型，树 + 列表参考分类管理）。
 * 部门使用稳定 ID、唯一编码，支持上级、负责人、联系方式、排序与状态。
 */

export const departmentsUrl = '/api/demo/departments'
export const departmentStatusLabels = { active: '启用', inactive: '停用' } as const
/** 根节点（无上级）在列表和编辑器中的统一占位文案 */
export const rootParentLabel = '无上级部门'

export interface DepartmentFields {
  name: string
  /** 部门唯一编码 */
  code: string
  /** 上级部门 ID；根部门为 null */
  parentId: string | null
  /** 负责人 */
  leader: string
  /** 联系方式 */
  contact: string
  sortOrder: number
  status: keyof typeof departmentStatusLabels
}

export interface ManagedDepartment extends DepartmentFields {
  id: string
  updatedAt: string
}

/** 列表行：上级部门名称由 Handler 依据最新存储计算 */
export interface DepartmentRow extends ManagedDepartment {
  parentName: string | null
}

/** 部门列表的额外 URL 条件：选中的树节点（该节点及全部后代） */
export const departmentConditions: DirectoryConditions<{ nodeId: string }> = {
  defaults: { nodeId: 'all' },
  parse: (params) => ({ nodeId: readStringParam(params, 'nodeId', 'all') }),
}

export function fetchDepartments(query: ListQuery & { nodeId: string }, signal: AbortSignal) {
  return apiRequest<ListResult<DepartmentRow>>(`${departmentsUrl}?${listSearchParams(query)}`, { signal })
}

/** 树端点返回全部部门数据（构树、上级选择与父级名称推导用），不受列表筛选与分页影响 */
export function fetchDepartmentTree(signal: AbortSignal) {
  return apiRequest<{ departments: ManagedDepartment[] }>(`${departmentsUrl}/tree`, { signal })
}

export function saveDepartment(fields: DepartmentFields, id?: string) {
  return sendJson<ManagedDepartment>(id ? `${departmentsUrl}/${id}` : departmentsUrl, id ? 'PATCH' : 'POST', fields)
}

/** 启停部门（停用保留既有用户关联） */
export function updateDepartmentStatus(id: string, status: DepartmentFields['status']) {
  return sendJson<ManagedDepartment>(`${departmentsUrl}/${id}`, 'PATCH', { status })
}

export function deleteDepartment(id: string) {
  return apiRequest<{ id: string }>(`${departmentsUrl}/${id}`, { method: 'DELETE' })
}

/** 用户表单所需的最小部门选项数据（独立于管理页完整列表授权） */
export interface DepartmentOption {
  id: string
  name: string
  status: keyof typeof departmentStatusLabels
}

export function fetchDepartmentOptions(signal: AbortSignal) {
  return apiRequest<{ departments: DepartmentOption[] }>(`${departmentsUrl}/options`, { signal })
}

/** 表单排序值校验：只接受安全范围内的整数 */
export function validSortOrder(value: string) {
  return /^-?\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value.trim()))
}
