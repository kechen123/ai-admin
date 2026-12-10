import { useQuery } from '@tanstack/react-query'
import { apiRequest } from '@/app/api/apiClient'
import type { DemoRecord, DemoScenario } from '@/mocks/design-system/recordContract'
import { demoRecordsUrl } from '@/mocks/design-system/recordContract'

async function fetchDemoRecords(scenario: DemoScenario): Promise<DemoRecord[]> {
  const data = await apiRequest<{ records: DemoRecord[] }>(`${demoRecordsUrl}?scenario=${scenario}`)
  return data.records
}

/** 唯一的示例只读请求（GET /api/demo/records），覆盖加载 / 失败 / 重试 / 空状态 */
export function useDemoRecords(scenario: DemoScenario) {
  return useQuery({
    queryKey: ['demo-records', scenario],
    queryFn: () => fetchDemoRecords(scenario),
    retry: false,
  })
}
