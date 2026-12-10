import { apiRequest } from '@/app/api/apiClient'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { operationLogsUrl } from './logModel'
import type { LogConditions, OperationLog } from './logModel'

export function fetchOperationLogs(query: ListQuery & LogConditions, signal: AbortSignal) {
  return apiRequest<ListResult<OperationLog>>(`${operationLogsUrl}?${listSearchParams(query)}`, { signal })
}
