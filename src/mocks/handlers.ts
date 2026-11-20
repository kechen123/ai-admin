import { delay, http, HttpResponse } from 'msw'
import type { DemoScenario } from './demoData'
import { demoRecords, demoRecordsUrl } from './demoData'
import { userHandlers } from './userHandlers'
import { productHandlers } from './productHandlers'
import { categoryHandlers } from './categoryHandlers'

export const handlers = [
  http.get(demoRecordsUrl, async ({ request }) => {
    const scenario = (new URL(request.url).searchParams.get('scenario') ?? 'normal') as DemoScenario

    // 固定短延迟，便于观察加载态
    await delay(300)

    if (scenario === 'error') {
      return HttpResponse.json({ message: '演示请求失败' }, { status: 500 })
    }
    if (scenario === 'empty') {
      return HttpResponse.json({ records: [] })
    }
    return HttpResponse.json({ records: demoRecords })
  }),
  ...userHandlers,
  ...productHandlers,
  ...categoryHandlers,
]
