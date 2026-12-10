import { describe, expect, it } from 'vitest'
import type { DemoRecord } from '@/mocks/design-system/recordContract'
import { demoRecords } from '@/mocks/design-system/recordSeed'
import { filterRecords } from './filterRecords'

const sample: DemoRecord[] = demoRecords

describe('filterRecords', () => {
  it('关键字为空且状态为 all 时返回全部记录', () => {
    expect(filterRecords(sample, { keyword: '', status: 'all' })).toHaveLength(sample.length)
  })

  it('按名称、编号或负责人匹配关键字（忽略大小写与首尾空格）', () => {
    expect(filterRecords(sample, { keyword: ' 003 ', status: 'all' }).map((r) => r.id)).toEqual([
      'REC-2026-003',
    ])
    expect(filterRecords(sample, { keyword: 'rec-2026-005', status: 'all' }).map((r) => r.id)).toEqual([
      'REC-2026-005',
    ])
    expect(filterRecords(sample, { keyword: '负责人丁', status: 'all' }).map((r) => r.id)).toEqual([
      'REC-2026-005',
    ])
  })

  it('按状态筛选', () => {
    const pending = filterRecords(sample, { keyword: '', status: 'pending' })
    expect(pending.length).toBeGreaterThan(0)
    expect(pending.every((r) => r.status === 'pending')).toBe(true)
  })

  it('关键字与状态组合筛选', () => {
    const result = filterRecords(sample, { keyword: '负责人甲', status: 'active' })
    expect(result.map((r) => r.id)).toEqual(['REC-2026-001'])
  })

  it('无匹配时返回空数组', () => {
    expect(filterRecords(sample, { keyword: '不存在的记录', status: 'all' })).toEqual([])
    expect(filterRecords(sample, { keyword: '', status: 'inactive' }).length).toBeGreaterThan(0)
    expect(filterRecords(sample, { keyword: 'zzz', status: 'inactive' })).toEqual([])
  })
})
