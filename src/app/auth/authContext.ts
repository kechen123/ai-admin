import { createContext, useContext } from 'react'
import { hasPermission } from './permissions'
import type { Permission } from './permissions'
import type { SessionRestoreReason, SessionUser } from './session'

export type AuthStatus = 'starting' | 'restore-failed' | 'mock-failed' | 'plain' | 'anonymous' | 'authenticated'

export interface AuthValue {
  status: AuthStatus
  user: SessionUser | null
  permissions: Permission[]
  /** 登录页反馈：会话过期或登录状态失效 */
  note: SessionRestoreReason | null
  login: (account: string, password: string) => Promise<void>
  logout: () => Promise<void>
  /** 初始化恢复失败后手动重试（结束加载、恢复会话） */
  retryRestore: () => void
  /** 操作判断：普通构建与 Mock 启动失败时保持 v1 可用；其余基于 Mock 返回的有效权限 */
  can: (permission?: Permission) => boolean
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth 必须在 AuthProvider 内使用')
  return value
}

/** 操作权限判断 Hook（页面访问、菜单可见和操作共用同一份有效权限） */
export function usePermission() {
  const { can } = useAuth()
  return can
}

/** 权限判断的共享实现（普通构建与 Mock 启动失败保持 v1 可用） */
export function canWithStatus(
  status: AuthStatus,
  permissions: readonly Permission[],
  permission?: Permission,
): boolean {
  if (status === 'plain' || status === 'mock-failed') return true
  return status === 'authenticated' && hasPermission(permissions, permission)
}
