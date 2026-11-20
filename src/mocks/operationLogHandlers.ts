import { http } from 'msw'
import { operationLogsUrl } from '../pages/system/logs/logsApi'
import { requirePermission } from './authGuard'
import { demoList, withDemoDelay } from './demoStore'
import { readOperationLogs } from './operationLog'

export const operationLogHandlers = [
  // 只读端点：日志读取不产生日志
  http.get(operationLogsUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'logs:view')
    if (!denied.ok) return denied.response
    // demoList 排序约定依赖 name / updatedAt：日志行映射到对象摘要与时间
    const rows = readOperationLogs().map((log) => ({ ...log, name: log.target, updatedAt: log.at }))
    return demoList(request, rows, (log, query, params) => {
      const keyword = query.keyword.toLowerCase()
      const from = params.get('from')?.trim() ?? ''
      const to = params.get('to')?.trim() ?? ''
      const day = log.at.slice(0, 10)
      return (query.status === 'all' || log.action === query.status)
        && (!from || day >= from)
        && (!to || day <= to)
        && (log.operator.toLowerCase().includes(keyword)
          || log.target.toLowerCase().includes(keyword)
          || log.detail.toLowerCase().includes(keyword))
    }, {
      at: (log) => log.at,
      operator: (log) => log.operator,
      module: (log) => log.module,
      action: (log) => log.action,
    })
  })),
]
