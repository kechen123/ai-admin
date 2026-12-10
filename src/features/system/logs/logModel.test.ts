import { isCalendarDate } from '@/shared/lib/validation'
import { describe, expect, it } from 'vitest'
import { formatLogDate, logDayOf, logInDayRange, validateLogRange } from './logModel'

describe('logDayOf（Asia/Shanghai 归日）', () => {
  it('跨 UTC 午夜的记录按展示日期归日', () => {
    // 2026-11-17T16:30:00Z = Asia/Shanghai 2026-11-18 00:30
    expect(logDayOf('2026-11-17T16:30:00.000Z')).toBe('2026-11-18')
    // 2026-11-17T15:59:00Z = Asia/Shanghai 2026-11-17 23:59
    expect(logDayOf('2026-11-17T15:59:00.000Z')).toBe('2026-11-17')
    // 恰好 UTC 午夜
    expect(logDayOf('2026-11-18T00:00:00.000Z')).toBe('2026-11-18')
  })

  it('展示日期与筛选归日一致', () => {
    const at = '2026-11-17T16:30:00.000Z'
    // 页面展示的日期（Asia/Shanghai）必须能用同一日期查到该记录
    expect(formatLogDate(at)).toContain('2026/11/18')
    expect(logInDayRange(at, '2026-11-18', '2026-11-18')).toBe(true)
    expect(logInDayRange(at, '2026-11-17', '2026-11-17')).toBe(false)
  })
})

describe('logInDayRange', () => {
  const mid = '2026-11-18T10:05:00.000Z'

  it('起止日期闭区间命中', () => {
    expect(logInDayRange(mid, '2026-11-18', '2026-11-18')).toBe(true)
    expect(logInDayRange(mid, '2026-11-17', '2026-11-19')).toBe(true)
    expect(logInDayRange(mid, '2026-11-19', '2026-11-20')).toBe(false)
    expect(logInDayRange(mid, '2026-11-16', '2026-11-17')).toBe(false)
  })

  it('单端或空串表示不限', () => {
    expect(logInDayRange(mid, '2026-11-18', '')).toBe(true)
    expect(logInDayRange(mid, '', '2026-11-18')).toBe(true)
    expect(logInDayRange(mid, '', '')).toBe(true)
    expect(logInDayRange(mid, '2026-11-19', '')).toBe(false)
    expect(logInDayRange(mid, '', '2026-11-17')).toBe(false)
  })
})

describe('日期校验', () => {
  it('isCalendarDate 只接受真实存在的 YYYY-MM-DD', () => {
    expect(isCalendarDate('2026-11-01')).toBe(true)
    expect(isCalendarDate('2026-02-28')).toBe(true)
    expect(isCalendarDate('2026-02-30')).toBe(false)
    expect(isCalendarDate('2026-13-01')).toBe(false)
    expect(isCalendarDate('2026-11-1')).toBe(false)
    expect(isCalendarDate('2026/11/01')).toBe(false)
    expect(isCalendarDate('')).toBe(false)
  })

  it('validateLogRange 校验格式与先后顺序', () => {
    expect(validateLogRange('', '')).toBeNull()
    expect(validateLogRange('2026-11-01', '2026-11-30')).toBeNull()
    expect(validateLogRange('2026-11-01', '')).toBeNull()
    expect(validateLogRange('2026-11-30', '2026-11-30')).toBeNull()
    expect(validateLogRange('2026-11-30', '2026-11-01')).toBe('开始日期不能晚于结束日期。')
    expect(validateLogRange('2026-02-30', '')).toBe('开始日期格式应为 YYYY-MM-DD，如 2026-11-01。')
    expect(validateLogRange('', 'abc')).toBe('结束日期格式应为 YYYY-MM-DD，如 2026-11-30。')
  })
})
