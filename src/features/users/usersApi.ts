import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { usersUrl } from './userModel'
import type { UserFields, UserRow } from './userModel'

export function fetchUsers(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<UserRow>>(`${usersUrl}?${listSearchParams(query)}`, { signal })
}

export function fetchUser(id: string, signal: AbortSignal) {
  return apiRequest<UserRow>(`${usersUrl}/${encodeURIComponent(id)}`, { signal })
}

export function saveUser(fields: UserFields, id?: string) {
  return sendJson<UserRow>(id ? `${usersUrl}/${id}` : usersUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteUser(id: string) {
  return apiRequest<{ id: string }>(`${usersUrl}/${id}`, { method: 'DELETE' })
}

export function resetUsers() {
  return sendJson<{ total: number }>(`${usersUrl}/reset`, 'POST')
}
