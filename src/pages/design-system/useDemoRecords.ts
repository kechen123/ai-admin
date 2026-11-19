import { useQuery } from '@tanstack/react-query'
import type { DemoRecord, DemoScenario } from '../../mocks/demoData'
import { demoRecordsUrl } from '../../mocks/demoData'

async function fetchDemoRecords(scenario: DemoScenario): Promise<DemoRecord[]> {
  const response = await fetch(`${demoRecordsUrl}?scenario=${scenario}`)
  if (!response.ok) {
    throw new Error(`示例请求失败（HTTP ${response.status}）`)
  }
  const data = (await response.json()) as { records: DemoRecord[] }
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
