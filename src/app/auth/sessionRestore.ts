/**
 * 会话恢复的纯逻辑：为恢复请求绑定发起时的会话标识与请求顺序。
 * - 退出、到期或新登录后作废旧响应（迟到响应放行并丢弃，不改变会话状态）
 * - 过期 / 失效以当前请求的明确会话拒绝（401）为准，网络等失败不清理会话标识
 * - 初始化恢复失败（failed）由调用方结束加载并提供重试
 */
import { ApiError } from '@/shared/http/ApiError'
import type { SessionRestoreReason } from './session'

/** 恢复请求票据：发起时的会话标识 + 请求顺序 */
export interface RestoreTicket {
  /** 发起时的会话标识（当前标签页保存的 token；无会话为 null） */
  token: string | null
  /** 请求顺序：发起与作废都递增，保证旧响应整体失效 */
  seq: number
}

/**
 * 恢复守卫：绑定发起时的会话标识与请求顺序。
 * 作废（退出 / 到期 / 新登录）后，在途响应一律视为迟到并放行。
 */
export class RestoreGuard {
  private seq = 0
  private readonly currentToken: () => string | null

  constructor(currentToken: () => string | null) {
    this.currentToken = currentToken
  }

  /** 发起恢复请求：记录当前会话标识与最新请求顺序 */
  begin(): RestoreTicket {
    this.seq += 1
    return { token: this.currentToken(), seq: this.seq }
  }

  /** 退出、到期或新登录后作废所有在途恢复响应 */
  invalidate() {
    this.seq += 1
  }

  /** 响应是否仍可应用：必须是最新请求，且会话标识未被替换或清除 */
  settle(ticket: RestoreTicket): boolean {
    return ticket.seq === this.seq && ticket.token === this.currentToken()
  }
}

export type RestoreResult<T> =
  | { status: 'applied'; data: T }
  | { status: 'stale' }
  | { status: 'rejected'; reason: SessionRestoreReason }
  | { status: 'failed' }

/** 明确的会话拒绝（401）才判定过期 / 失效；其余异常一律视为可重试的失败 */
export function sessionRejection(error: unknown): SessionRestoreReason | null {
  if (error instanceof ApiError && error.status === 401) {
    return error.reason === 'expired' ? 'expired' : 'invalid'
  }
  return null
}

/**
 * 执行一次会话恢复请求并按票据结算：
 * 迟到响应（已作废 / 已被更新请求取代）放行并丢弃；
 * 当前请求的明确会话拒绝返回 rejected，其余失败返回 failed 供重试。
 */
export async function runRestore<T>(
  guard: RestoreGuard,
  request: () => Promise<T>,
): Promise<RestoreResult<T>> {
  const ticket = guard.begin()
  try {
    const data = await request()
    return guard.settle(ticket) ? { status: 'applied', data } : { status: 'stale' }
  } catch (error) {
    if (!guard.settle(ticket)) return { status: 'stale' }
    const reason = sessionRejection(error)
    return reason ? { status: 'rejected', reason } : { status: 'failed' }
  }
}

/**
 * 按到期时间调度主动退出（前端到期兜底；Mock 侧每次校验也会拒绝过期会话）。
 * 到期时间已过时立即触发；返回取消函数供清理。
 */
export function scheduleSessionExpiry(expiresAt: string, onExpire: () => void): () => void {
  const remaining = Date.parse(expiresAt) - Date.now()
  if (!(remaining > 0)) {
    onExpire()
    return () => {}
  }
  const timer = setTimeout(onExpire, remaining)
  return () => clearTimeout(timer)
}
