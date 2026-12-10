import { apiRequest, sendJson } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { dictionariesUrl } from './dictionaryModel'
import type { DictionaryItemFields, DictionaryOption, DictionaryTypeFields, DictionaryTypeRow, ManagedDictionaryItem, ManagedDictionaryType } from './dictionaryModel'

export function fetchDictionaryTypes(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<DictionaryTypeRow>>(`${dictionariesUrl}?${listSearchParams(query)}`, { signal })
}

export function saveDictionaryType(fields: DictionaryTypeFields, id?: string) {
  return sendJson<ManagedDictionaryType>(id ? `${dictionariesUrl}/${id}` : dictionariesUrl, id ? 'PATCH' : 'POST', fields)
}

export function updateDictionaryTypeStatus(id: string, status: DictionaryTypeFields['status']) {
  return sendJson<ManagedDictionaryType>(`${dictionariesUrl}/${id}`, 'PATCH', { status })
}

export function deleteDictionaryType(id: string) {
  return apiRequest<{ id: string }>(`${dictionariesUrl}/${id}`, { method: 'DELETE' })
}

export function fetchDictionaryItems(typeId: string, signal: AbortSignal) {
  return apiRequest<{ items: ManagedDictionaryItem[] }>(`${dictionariesUrl}/${typeId}/items`, { signal })
}

export function saveDictionaryItem(fields: DictionaryItemFields, id?: string) {
  return sendJson<ManagedDictionaryItem>(
    id ? `${dictionariesUrl}/items/${id}` : `${dictionariesUrl}/${fields.typeId}/items`,
    id ? 'PATCH' : 'POST',
    fields,
  )
}

export function updateDictionaryItemStatus(id: string, status: DictionaryItemFields['status']) {
  return sendJson<ManagedDictionaryItem>(`${dictionariesUrl}/items/${id}`, 'PATCH', { status })
}

export function deleteDictionaryItem(id: string) {
  return apiRequest<{ id: string }>(`${dictionariesUrl}/items/${id}`, { method: 'DELETE' })
}

/** 按类型编码查询消费选项（独立的消费查询权限） */
export function fetchDictionaryOptions(code: string, signal: AbortSignal) {
  return apiRequest<{ options: DictionaryOption[] }>(
    `${dictionariesUrl}/options?code=${encodeURIComponent(code)}`, { signal })
}
