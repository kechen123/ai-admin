import { delay, http, HttpResponse } from 'msw'
import type { DemoScenario } from './demoData'
import { demoRecords, demoRecordsUrl } from './demoData'
import { authHandlers } from './authHandlers'
import { requirePermission } from './authGuard'
import { userHandlers } from './userHandlers'
import { productHandlers } from './productHandlers'
import { categoryHandlers } from './categoryHandlers'
import { roleHandlers } from './roleHandlers'
import { departmentHandlers } from './departmentHandlers'
import { menuHandlers } from './menuHandlers'
import { dictionaryHandlers } from './dictionaryHandlers'
import { operationLogHandlers } from './operationLogHandlers'

export const handlers = [
  http.get(demoRecordsUrl, ({ request }) => {
    const denied = requirePermission(request, 'design-system:view')
    if (!denied.ok) return denied.response
    const scenario = (new URL(request.url).searchParams.get('scenario') ?? 'normal') as DemoScenario

    // 固定短延迟，便于观察加载态
    return delay(300).then(() => {
      if (scenario === 'error') {
        return HttpResponse.json({ message: '演示请求失败' }, { status: 500 })
      }
      if (scenario === 'empty') {
        return HttpResponse.json({ records: [] })
      }
      return HttpResponse.json({ records: demoRecords })
    })
  }),
  ...authHandlers,
  ...userHandlers,
  ...productHandlers,
  ...categoryHandlers,
  ...roleHandlers,
  ...departmentHandlers,
  ...menuHandlers,
  ...dictionaryHandlers,
  ...operationLogHandlers,
]
