import { apiRequest } from '../../../app/apiClient'
import { listSearchParams } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'
import type { DirectoryConditions } from '../../directory/useDirectoryList'
import { operationActionLabels } from '../../../mocks/operationLog'
import type { OperationAction, OperationLog } from '../../../mocks/operationLog'

/**
 * 操作日志（只读管理页）：统一 Mock 写操作入口产生的记录。
 * 只展示允许的摘要字段（操作人、模块、类型、对象、时间、结果、描述）。
 */

export const operationLogsUrl = '/api/demo/operation-logs'

export type { OperationAction, OperationLog }
export { operationActionLabels }

/** 操作类型筛选选项 */
export const operationActionOptions = Object.entries(operationActionLabels)
  .map(([value, label]) => ({ value, label }))

/** 时间范围条件（YYYY-MM-DD，缺失或非法视为不限） */
export type LogConditions = Record<'from' | 'to', string>

function readDateParam(params: URLSearchParams, name: string) {
  const value = params.get(name)?.trim() ?? ''
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : ''
}

export const logConditions: DirectoryConditions<LogConditions> = {
  defaults: { from: '', to: '' },
  parse: (params) => ({ from: readDateParam(params, 'from'), to: readDateParam(params, 'to') }),
}

export function fetchOperationLogs(query: ListQuery & LogConditions, signal: AbortSignal) {
  return apiRequest<ListResult<OperationLog>>(`${operationLogsUrl}?${listSearchParams(query)}`, { signal })
}
