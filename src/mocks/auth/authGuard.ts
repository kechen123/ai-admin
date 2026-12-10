import { hasPermission } from '@/app/auth/permissions'
import type { Permission } from '@/app/auth/permissions'
import { sessionHeaderName } from '@/app/auth/session'
import { mockError } from '@/mocks/store/demoStore'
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
 * 权限缺省表示仅需登录；也支持「任一权限」的选项类端点。
 */
export function requirePermission(request: Request, permission?: Permission): RequireResult {
  return requireAnyPermission(request, permission ? [permission] : [])
}

export function requireAnyPermission(request: Request, permissions: readonly Permission[]): RequireResult {
  const result = readIdentity(sessionTokenFrom(request))
  if (!result.ok) {
    if (result.reason === 'expired') {
      return { ok: false, response: mockError('演示会话已过期，请重新登录。', 401, undefined, 'expired') }
    }
    return { ok: false, response: mockError('未登录或登录状态已失效，请重新登录。', 401, undefined, result.reason) }
  }
  const granted = result.identity.permissions
  if (permissions.length > 0 && !permissions.some((permission) => hasPermission(granted, permission))) {
    return { ok: false, response: mockError('当前账号没有该操作的权限。', 403), identity: result.identity }
  }
  return result
}
