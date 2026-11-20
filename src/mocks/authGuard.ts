import { hasPermission } from '../app/permissions'
import type { Permission } from '../app/permissions'
import { sessionHeaderName } from '../app/apiClient'
import { mockError } from './demoStore'
import { readIdentity } from './sessionStore'
import type { DemoIdentity } from './sessionStore'

export function sessionTokenFrom(request: Request): string | null {
  return request.headers.get(sessionHeaderName) || null
}

export type RequireResult =
  | { ok: true; identity: DemoIdentity }
  | { ok: false; response: Response; identity?: DemoIdentity }

/**
 * Mock 侧会话与权限检查：无有效会话返回 401（区分过期与失效），
 * 有会话但缺权限返回 403（附身份供失败日志使用）。
 */
export function requirePermission(request: Request, permission?: Permission): RequireResult {
  const result = readIdentity(sessionTokenFrom(request))
  if (!result.ok) {
    if (result.reason === 'expired') {
      return { ok: false, response: mockError('演示会话已过期，请重新登录。', 401, undefined, 'expired') }
    }
    return { ok: false, response: mockError('未登录或登录状态已失效，请重新登录。', 401, undefined, result.reason) }
  }
  if (!hasPermission(result.identity.permissions, permission)) {
    return { ok: false, response: mockError('当前账号没有该操作的权限。', 403), identity: result.identity }
  }
  return result
}
