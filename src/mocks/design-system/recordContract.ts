/** 设计系统只读示例的请求与响应契约。 */
export const demoRecordsUrl = '/api/demo/records'

export type DemoRecordStatus = 'active' | 'inactive' | 'pending'

export type DemoScenario = 'normal' | 'empty' | 'error'

export interface DemoRecord {
  id: string
  name: string
  owner: string
  status: DemoRecordStatus
  updatedAt: string
  description: string
}

export interface DemoRecordsResponse {
  records: DemoRecord[]
}

export const demoStatusLabels: Record<DemoRecordStatus, string> = {
  active: '启用',
  inactive: '停用',
  pending: '待审核',
}

export const demoScenarioLabels: Record<DemoScenario, string> = {
  normal: '正常',
  empty: '空数据',
  error: '请求失败',
}
