import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { departmentsUrl } from './departmentModel'
import type { DepartmentFields, DepartmentOption, DepartmentRow, ManagedDepartment } from './departmentModel'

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

export function fetchDepartmentOptions(signal: AbortSignal) {
  return apiRequest<{ departments: DepartmentOption[] }>(`${departmentsUrl}/options`, { signal })
}
