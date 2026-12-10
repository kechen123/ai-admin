import { http, HttpResponse } from 'msw'
import { resolvePermissions } from '@/app/auth/permissions'
import { loginUrl, logoutUrl, sessionUrl } from '@/app/auth/session'
import { demoAdminUserId, findDemoAccount } from './authAccounts'
import { sessionTokenFrom } from './authGuard'
import { mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { rolesStore } from '@/mocks/roles/roleStore'
import { createSession, readIdentity, removeSession } from './sessionStore'
import { readUsers } from '@/mocks/users/userStore'

function permissionsOf(userId: string, roleIds: readonly string[]) {
  return resolvePermissions({
    roleIds,
    fullAccess: userId === demoAdminUserId,
  }, rolesStore.read())
}

async function login(request: Request) {
  const body = await request.json().catch(() => null) as { account?: unknown; password?: unknown } | null
  const account = typeof body?.account === 'string' ? findDemoAccount(body.account) : undefined
  const password = typeof body?.password === 'string' ? body.password : ''
  // 账号与密码错误统一提示，不区分命中情况
  if (!account || password !== account.password) return mockError('账号或密码错误。', 401, undefined, 'invalid')
  const user = readUsers().find((entry) => entry.id === account.userId)
  if (!user) return mockError('演示账号绑定的用户已不存在，无法登录。', 403)
  if (user.status !== 'active') return mockError('该演示账号已停用，无法登录。', 403)
  const record = createSession(user.id)
  return HttpResponse.json({
    token: record.id,
    user: { id: user.id, name: user.name, email: user.email, status: user.status },
    permissions: permissionsOf(user.id, user.roleIds),
    expiresAt: record.expiresAt,
  }, { status: 201 })
}

function restore(request: Request) {
  const result = readIdentity(sessionTokenFrom(request))
  if (!result.ok) {
    if (result.reason === 'expired') return mockError('演示会话已过期，请重新登录。', 401, undefined, 'expired')
    return mockError('登录状态已失效，请重新登录。', 401, undefined, result.reason)
  }
  return HttpResponse.json({
    user: {
      id: result.identity.userId,
      name: result.identity.name,
      email: result.identity.email,
      status: result.identity.status,
    },
    permissions: result.identity.permissions,
    expiresAt: result.identity.expiresAt,
  })
}

function logout(request: Request) {
  const token = sessionTokenFrom(request)
  if (token) removeSession(token)
  return HttpResponse.json({ ok: true })
}

export const authHandlers = [
  http.post(loginUrl, ({ request }) => withDemoDelay(() => login(request))),
  http.get(sessionUrl, ({ request }) => withDemoDelay(() => restore(request))),
  http.post(logoutUrl, ({ request }) => withDemoDelay(() => logout(request))),
]
