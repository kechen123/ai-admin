import type { DemoRecord, DemoRecordStatus } from '@/mocks/design-system/recordContract'

export interface DemoRecordFilters {
  keyword: string
  status: DemoRecordStatus | 'all'
}

/** 纯函数：按关键字（名称 / 编号 / 负责人）与状态筛选示例记录 */
export function filterRecords(records: DemoRecord[], filters: DemoRecordFilters): DemoRecord[] {
  const keyword = filters.keyword.trim().toLowerCase()
  return records.filter((record) => {
    const statusMatched = filters.status === 'all' || record.status === filters.status
    const keywordMatched =
      keyword.length === 0 ||
      record.name.toLowerCase().includes(keyword) ||
      record.id.toLowerCase().includes(keyword) ||
      record.owner.toLowerCase().includes(keyword)
    return statusMatched && keywordMatched
  })
}
