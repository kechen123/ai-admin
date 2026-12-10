import { delay, http, HttpResponse } from 'msw'
import { requirePermission } from '@/mocks/auth/authGuard'
import type { DemoScenario } from './recordContract'
import { demoRecordsUrl } from './recordContract'
import { demoRecords } from './recordSeed'

export const recordHandlers = [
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
  })
]
