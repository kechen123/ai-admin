import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from '@/shared/http/ApiError'
import { RestoreGuard, runRestore, scheduleSessionExpiry, sessionRejection } from './sessionRestore'
import type { SessionInfo } from './session'

function info(id: string): SessionInfo {
  return {
    user: { id, name: `用户${id}`, email: `u${id}@example.com`, status: 'active' },
    permissions: ['users:view'],
    expiresAt: '2026-11-20T18:00:00.000Z',
  }
}

describe('RestoreGuard', () => {
  it('绑定发起时的会话标识与请求顺序', () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    const first = guard.begin()
    expect(first).toEqual({ token: 'token-a', seq: 1 })
    token = 'token-b'
    const second = guard.begin()
    expect(second).toEqual({ token: 'token-b', seq: 2 })
  })

  it('退出后作废旧响应：迟到响应放行', () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    const ticket = guard.begin()
    // 退出：会话标识清除并作废在途响应
    token = null
    guard.invalidate()
    expect(guard.settle(ticket)).toBe(false)
  })

  it('新登录替换会话标识后旧响应不可应用', () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    const ticket = guard.begin()
    token = 'token-b'
    expect(guard.settle(ticket)).toBe(false)
  })

  it('更新的请求发起后旧请求响应不可应用', () => {
    const guard = new RestoreGuard(() => 'token-a')
    const oldTicket = guard.begin()
    const newTicket = guard.begin()
    expect(guard.settle(oldTicket)).toBe(false)
    expect(guard.settle(newTicket)).toBe(true)
  })

  it('当前请求未被取代时可正常结算', () => {
    const guard = new RestoreGuard(() => 'token-a')
    const ticket = guard.begin()
    expect(guard.settle(ticket)).toBe(true)
  })
})

describe('sessionRejection', () => {
  it('仅明确的 401 会话拒绝判定过期 / 失效', () => {
    expect(sessionRejection(new ApiError('x', undefined, 401, 'expired'))).toBe('expired')
    expect(sessionRejection(new ApiError('x', undefined, 401, 'invalid'))).toBe('invalid')
    expect(sessionRejection(new ApiError('x', undefined, 401))).toBe('invalid')
    expect(sessionRejection(new ApiError('x', undefined, 500))).toBeNull()
    expect(sessionRejection(new TypeError('network'))).toBeNull()
    expect(sessionRejection(null)).toBeNull()
  })
})

describe('runRestore', () => {
  it('成功响应按当前票据应用', async () => {
    const guard = new RestoreGuard(() => 'token-a')
    const result = await runRestore(guard, async () => info('1'))
    expect(result).toEqual({ status: 'applied', data: info('1') })
  })

  it('退出后迟到的成功响应放行并丢弃', async () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    let release: ((value: SessionInfo) => void) | undefined
    const pending = runRestore(guard, () => new Promise<SessionInfo>((resolve) => { release = resolve }))
    // 响应到达前退出
    token = null
    guard.invalidate()
    release?.(info('9'))
    expect(await pending).toEqual({ status: 'stale' })
  })

  it('退出后迟到的失败响应同样放行，不影响新状态', async () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    let reject: ((error: unknown) => void) | undefined
    const pending = runRestore(guard, () => new Promise<SessionInfo>((_resolve, rej) => { reject = rej }))
    token = null
    guard.invalidate()
    reject?.(new ApiError('expired', undefined, 401, 'expired'))
    // 迟到的过期拒绝不得把状态判定为过期
    expect(await pending).toEqual({ status: 'stale' })
  })

  it('当前请求的明确会话拒绝按过期 / 失效结算', async () => {
    const guard = new RestoreGuard(() => 'token-a')
    await expect(runRestore(guard, () => Promise.reject(new ApiError('e', undefined, 401, 'expired'))))
      .resolves.toEqual({ status: 'rejected', reason: 'expired' })
    await expect(runRestore(guard, () => Promise.reject(new ApiError('i', undefined, 401, 'invalid'))))
      .resolves.toEqual({ status: 'rejected', reason: 'invalid' })
  })

  it('网络失败返回 failed 供重试，重试成功后正常应用', async () => {
    const guard = new RestoreGuard(() => 'token-a')
    const failed = await runRestore(guard, () => Promise.reject(new TypeError('network down')))
    expect(failed).toEqual({ status: 'failed' })
    // 失败不作废票据：同一会话可直接重试
    const retried = await runRestore(guard, async () => info('2'))
    expect(retried).toEqual({ status: 'applied', data: info('2') })
  })

  it('网络失败重试期间会话标识变化后旧响应丢弃', async () => {
    let token: string | null = 'token-a'
    const guard = new RestoreGuard(() => token)
    const failed = await runRestore(guard, () => Promise.reject(new TypeError('network down')))
    expect(failed).toEqual({ status: 'failed' })
    // 重试发起后、响应到达前发生新登录
    let release: ((value: SessionInfo) => void) | undefined
    const pending = runRestore(guard, () => new Promise<SessionInfo>((resolve) => { release = resolve }))
    token = 'token-b'
    guard.invalidate()
    release?.(info('3'))
    expect(await pending).toEqual({ status: 'stale' })
  })
})

describe('scheduleSessionExpiry', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-20T10:00:00.000Z'))
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('虚拟时钟快进四小时触发到期退出', () => {
    const onExpire = vi.fn()
    // 演示会话有效期为 4 小时
    scheduleSessionExpiry('2026-11-20T14:00:00.000Z', onExpire)
    expect(onExpire).not.toHaveBeenCalled()
    vi.advanceTimersByTime(4 * 60 * 60 * 1000)
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('到期前取消调度不再触发', () => {
    const onExpire = vi.fn()
    const cancel = scheduleSessionExpiry('2026-11-20T14:00:00.000Z', onExpire)
    vi.advanceTimersByTime(2 * 60 * 60 * 1000)
    cancel()
    vi.advanceTimersByTime(4 * 60 * 60 * 1000)
    expect(onExpire).not.toHaveBeenCalled()
  })

  it('到期时间已过时立即触发', () => {
    const onExpire = vi.fn()
    scheduleSessionExpiry('2026-11-20T09:00:00.000Z', onExpire)
    expect(onExpire).toHaveBeenCalledTimes(1)
  })
})
