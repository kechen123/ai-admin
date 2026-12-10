import { demoAdminUserId } from './authAccounts'
import { readUsers } from '@/mocks/users/userStore'
import { rolesStore } from '@/mocks/roles/roleStore'
import { resolvePermissions } from '@/app/auth/permissions'
import type { Permission } from '@/app/auth/permissions'

/**
 * 演示会话的 Mock 侧记录（可刷新恢复）。
 * 客户端只保存会话标识；记录本身含过期时间，Mock 在每次校验时检查过期。
 */

export interface SessionRecord {
  id: string
  userId: string
  createdAt: string
  expiresAt: string
}

export interface DemoIdentity {
  token: string
  userId: string
  name: string
  email: string
  status: 'active' | 'inactive'
  permissions: Permission[]
  expiresAt: string
}

const storageKey = 'ai-admin:demo-sessions-v1'

/** 演示会话有效期；前端在到期时也会主动退出 */
export const sessionTtlMs = 4 * 60 * 60 * 1000

function readAll(): SessionRecord[] {
  try {
    const saved = globalThis.localStorage.getItem(storageKey)
    const rows: unknown = saved === null ? null : JSON.parse(saved)
    return Array.isArray(rows) ? rows as SessionRecord[] : []
  } catch {
    return []
  }
}

function writeAll(rows: SessionRecord[]) {
  globalThis.localStorage.setItem(storageKey, JSON.stringify(rows))
}

function prune(rows: SessionRecord[]) {
  const now = Date.now()
  return rows.filter((row) => Date.parse(row.expiresAt) > now)
}

export function createSession(userId: string): SessionRecord {
  const now = Date.now()
  const record: SessionRecord = {
    id: crypto.randomUUID(),
    userId,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + sessionTtlMs).toISOString(),
  }
  writeAll([...prune(readAll()), record])
  return record
}

export function removeSession(token: string) {
  writeAll(readAll().filter((row) => row.id !== token))
}

export function findSession(token: string): SessionRecord | 'expired' | undefined {
  const rows = prune(readAll())
  const record = rows.find((row) => row.id === token)
  if (record) return record
  return readAll().some((row) => row.id === token) ? 'expired' : undefined
}

export type IdentityResult =
  | { ok: true; identity: DemoIdentity }
  | { ok: false; reason: 'missing' | 'expired' | 'invalid' }

/**
 * 按会话标识解析身份与有效权限（每次基于最新数据）：
 * 多角色取启用角色授权的并集；默认管理员恒为完全授权。
 */
export function readIdentity(token: string | null): IdentityResult {
  if (!token) return { ok: false, reason: 'missing' }
  const found = findSession(token)
  if (found === 'expired') return { ok: false, reason: 'expired' }
  if (!found) return { ok: false, reason: 'invalid' }
  const user = readUsers().find((entry) => entry.id === found.userId)
  if (!user || user.status !== 'active') return { ok: false, reason: 'invalid' }
  const roles = rolesStore.read()
  const permissions = resolvePermissions({
    roleIds: user.roleIds,
    fullAccess: user.id === demoAdminUserId,
  }, roles)
  return {
    ok: true,
    identity: {
      token,
      userId: user.id,
      name: user.name,
      email: user.email,
      status: user.status,
      permissions,
      expiresAt: found.expiresAt,
    },
  }
}
