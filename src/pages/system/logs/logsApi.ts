import { apiRequest } from '../../../app/apiClient'
import { listSearchParams } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'
import type { DirectoryConditions } from '../../directory/useDirectoryList'
import { operationActionLabels } from '../../../mocks/operationLog'
import type { OperationAction, OperationLog } from '../../../mocks/operationLog'

/**
 * 操作日志（只读管理页）：统一 Mock 写操作入口产生的记录。
 * 只展示允许的摘要字段（操作人、模块、类型、对象、时间、结果、描述）。
 * 日志展示与日期筛选共用同一时区语义（Asia/Shanghai）：页面显示的日期即筛选命中的日期。
 */

export const operationLogsUrl = '/api/demo/operation-logs'

export type { OperationAction, OperationLog }
export { operationActionLabels }

/** 日志展示与筛选的统一时区 */
export const logTimeZone = 'Asia/Shanghai'

const logDayFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: logTimeZone, year: 'numeric', month: '2-digit', day: '2-digit',
})

const logDisplayFormat = new Intl.DateTimeFormat('zh-CN', {
  timeZone: logTimeZone,
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})

/** 记录时刻的日历日（YYYY-MM-DD，按统一时区换算，跨 UTC 午夜按展示日期归日） */
export function logDayOf(at: string): string {
  return logDayFormat.format(new Date(at))
}

/** 展示格式（与日志列表 / 详情一致） */
export function formatLogDate(value: string): string {
  return logDisplayFormat.format(new Date(value))
}

/** 记录是否落在 [from, to] 日历日内（空串表示该端不限） */
export function logInDayRange(at: string, from: string, to: string): boolean {
  const day = logDayOf(at)
  return (!from || day >= from) && (!to || day <= to)
}

/** 操作类型筛选选项 */
export const operationActionOptions = Object.entries(operationActionLabels)
  .map(([value, label]) => ({ value, label }))

/** 时间范围条件（YYYY-MM-DD，缺失或非法视为不限） */
export type LogConditions = Record<'from' | 'to', string>

/** 表单日期校验：真实存在的 YYYY-MM-DD */
export function validLogDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** 起止日期校验：格式、真实日期与先后顺序；通过返回 null，否则返回错误提示 */
export function validateLogRange(from: string, to: string): string | null {
  if (from && !validLogDate(from)) return '开始日期格式应为 YYYY-MM-DD，如 2026-11-01。'
  if (to && !validLogDate(to)) return '结束日期格式应为 YYYY-MM-DD，如 2026-11-30。'
  if (from && to && from > to) return '开始日期不能晚于结束日期。'
  return null
}

function readDateParam(params: URLSearchParams, name: string) {
  const value = params.get(name)?.trim() ?? ''
  return validLogDate(value) ? value : ''
}

export const logConditions: DirectoryConditions<LogConditions> = {
  defaults: { from: '', to: '' },
  parse: (params) => ({ from: readDateParam(params, 'from'), to: readDateParam(params, 'to') }),
}

export function fetchOperationLogs(query: ListQuery & LogConditions, signal: AbortSignal) {
  return apiRequest<ListResult<OperationLog>>(`${operationLogsUrl}?${listSearchParams(query)}`, { signal })
}
