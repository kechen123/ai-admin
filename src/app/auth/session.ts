/**
 * 演示会话的客户端侧：会话标识存取（仅当前标签页）、会话类型与回跳目标净化。
 * 密码不进入存储、缓存或日志；存储中只保留可刷新恢复的会话标识。
 */
import type { Permission } from './permissions'

export const sessionTokenKey = 'ai-admin:demo-session'
export const sessionHeaderName = 'X-Demo-Session'

/** 会话相关数据变化（角色、权限、用户状态或角色关联）后的刷新通知事件名 */
export const sessionChangedEvent = 'ai-admin:session-changed'

/** 跨标签页会话刷新通知的广播频道名 */
export const sessionChannelName = 'ai-admin:session'

/** 演示会话端点（契约在此定义，Mock 与前端共用） */
export const loginUrl = '/api/demo/auth/login'
export const sessionUrl = '/api/demo/auth/session'
export const logoutUrl = '/api/demo/auth/logout'

export function readSessionToken(): string | null {
  try {
    return globalThis.sessionStorage?.getItem(sessionTokenKey) ?? null
  } catch {
    return null
  }
}

export function writeSessionToken(token: string) {
  try {
    globalThis.sessionStorage?.setItem(sessionTokenKey, token)
  } catch {
    // 存储不可用时会话仅在当前页面内有效，刷新后需重新登录
  }
}

export function clearSessionToken() {
  try {
    globalThis.sessionStorage?.removeItem(sessionTokenKey)
  } catch {
    // 忽略存储异常
  }
}

export interface SessionUser {
  id: string
  name: string
  email: string
  status: 'active' | 'inactive'
}

export interface SessionInfo {
  user: SessionUser
  permissions: Permission[]
  expiresAt: string
}

/** 登录接口响应：附带会话标识 */
export interface LoginResult extends SessionInfo {
  token: string
}

export type SessionRestoreReason = 'expired' | 'invalid'

const loginPath = '/login'

function hasControlChars(value: string) {
  for (const char of value) {
    const code = char.codePointAt(0) ?? 0
    if (code < 0x20 || code === 0x7f) return true
  }
  return false
}

/**
 * 纯逻辑：净化登录后回跳目标。
 * 只接受站内绝对路径（含查询参数与锚点）；拒绝外部地址、协议相对地址、
 * 反斜杠混淆、带协议的地址以及指向登录页自身的循环回跳，其余回退默认入口。
 */
export function sanitizeRedirect(raw: string | null | undefined, fallback = '/'): string {
  const value = (raw ?? '').trim()
  if (!value) return fallback
  if (!value.startsWith('/')) return fallback
  // 协议相对（//host）、反斜杠混淆（/\host）直接拒绝
  if (/^\/{2,}/.test(value) || value.startsWith('/\\') || value.includes('\\')) return fallback
  // 带协议或控制字符的地址拒绝（浏览器可能把 /path 容错成绝对地址）
  if (/^[a-z][a-z0-9+.-]*:/i.test(value.slice(1)) || hasControlChars(value)) return fallback
  const path = value.split(/[?#]/, 1)[0]
  if (path === loginPath || path === `${loginPath}/`) return fallback
  return value
}
