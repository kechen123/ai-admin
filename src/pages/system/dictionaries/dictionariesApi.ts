import { apiRequest, sendJson } from '../../../app/apiClient'
import { listSearchParams } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'

/**
 * 数据字典：字典类型与字典项的管理模型，以及按类型编码消费选项的统一接口。
 * 类型编码全局唯一；项编码和值在同一类型内唯一。
 */

export const dictionariesUrl = '/api/demo/dictionaries'
export const dictionaryStatusLabels = { active: '启用', inactive: '停用' } as const

export interface DictionaryTypeFields {
  name: string
  /** 类型编码（全局唯一） */
  code: string
  status: keyof typeof dictionaryStatusLabels
}

export interface ManagedDictionaryType extends DictionaryTypeFields {
  id: string
  updatedAt: string
}

/** 类型列表行：字典项数由 Handler 依据最新存储计算 */
export interface DictionaryTypeRow extends ManagedDictionaryType {
  itemCount: number
}

export interface DictionaryItemFields {
  typeId: string
  /** 项编码（同一类型内唯一） */
  code: string
  name: string
  /** 项值（同一类型内唯一） */
  value: string
  sortOrder: number
  status: keyof typeof dictionaryStatusLabels
}

export interface ManagedDictionaryItem extends DictionaryItemFields {
  id: string
  updatedAt: string
}

/** 消费选项条目（启用类型下的启用条目，稳定排序） */
export interface DictionaryOption {
  code: string
  name: string
  value: string
}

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

/** 表单字典项编码 / 值校验：1–50 个非空白字符 */
export function validItemToken(value: string) {
  return /^\S{1,50}$/.test(value.trim())
}
