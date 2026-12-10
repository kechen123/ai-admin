import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { isDemoDataEnabled, startDemoMocking } from '@/mocks/runtime/demoRuntime'
import { apiRequest } from '@/app/api/apiClient'
import { AuthContext, canWithStatus } from './authContext'
import type { AuthStatus, AuthValue } from './authContext'
import {
  clearSessionToken, loginUrl, logoutUrl, readSessionToken, sessionChangedEvent, sessionChannelName,
  sessionUrl, writeSessionToken,
} from './session'
import type { LoginResult, SessionInfo, SessionRestoreReason } from './session'
import { RestoreGuard, runRestore, scheduleSessionExpiry } from './sessionRestore'
import type { RestoreResult } from './sessionRestore'

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [status, setStatus] = useState<AuthStatus>(isDemoDataEnabled ? 'starting' : 'plain')
  const [note, setNote] = useState<SessionRestoreReason | null>(null)
  const sessionRef = useRef<SessionInfo | null>(null)
  const statusRef = useRef<AuthStatus>(status)
  // 恢复守卫：绑定发起时的会话标识与请求顺序，作废退出 / 到期 / 新登录后的迟到响应
  const guardRef = useRef<RestoreGuard | null>(null)
  guardRef.current ??= new RestoreGuard(readSessionToken)

  useEffect(() => {
    sessionRef.current = session
    statusRef.current = status
  }, [session, status])

  /** 清理前一身份的查询与界面状态，避免待完成请求重新带回旧数据 */
  const clearIdentityCaches = useCallback(() => {
    void client.cancelQueries()
    client.clear()
  }, [client])

  /** 结束一整套身份状态：清理缓存与会话标识（退出 / 到期 / 明确拒绝时调用） */
  const endIdentity = useCallback(() => {
    clearSessionToken()
    guardRef.current?.invalidate()
    setSession(null)
    clearIdentityCaches()
  }, [clearIdentityCaches])

  /** 应用当前请求的恢复结果；迟到响应（stale）放行并丢弃 */
  const applyRestoreResult = useCallback((result: RestoreResult<SessionInfo>) => {
    switch (result.status) {
      case 'stale':
        return
      case 'applied': {
        const previousId = sessionRef.current?.user.id
        if (previousId && previousId !== result.data.user.id) clearIdentityCaches()
        setSession(result.data)
        setNote(null)
        setStatus('authenticated')
        return
      }
      case 'rejected':
        endIdentity()
        setNote(result.reason)
        setStatus('anonymous')
        return
      case 'failed':
        // 网络等失败不清理会话标识：初始化恢复失败时结束加载并提供重试，已登录时保留现状
        if (statusRef.current !== 'authenticated') setStatus('restore-failed')
        return
    }
  }, [clearIdentityCaches, endIdentity])

  /** 从 Mock 恢复 / 刷新会话（刷新期间保留当前界面，失败时按原因处理） */
  const restore = useCallback(async () => {
    const result = await runRestore(
      guardRef.current as RestoreGuard,
      () => apiRequest<SessionInfo>(sessionUrl),
    )
    applyRestoreResult(result)
  }, [applyRestoreResult])

  // 初始化恢复失败后手动重试（重新发起恢复，成功后进入后台）
  const retryRestore = useCallback(() => {
    if (statusRef.current !== 'restore-failed') return
    setStatus('starting')
    void restore()
  }, [restore])

  // 演示环境就绪后恢复会话（复用 MSW 就绪状态）；区分初始化、会话过期、登录状态失效与 Mock 启动失败
  useEffect(() => {
    if (!isDemoDataEnabled) return
    let active = true
    void startDemoMocking().then((started) => {
      if (!active) return
      if (!started) {
        setStatus('mock-failed')
        return
      }
      const token = readSessionToken()
      if (!token) {
        setStatus('anonymous')
        return
      }
      void restore()
    })
    return () => {
      active = false
    }
  }, [restore])

  // 会话相关数据变化（本页事件与其他标签页广播）后刷新会话，反映撤权。
  // 仅在已建立会话时刷新：初始化中的恢复由启动流程负责，失败后不再重复发起。
  useEffect(() => {
    const onChange = () => {
      if (statusRef.current === 'authenticated' && readSessionToken()) void restore()
    }
    globalThis.addEventListener(sessionChangedEvent, onChange)
    let channel: BroadcastChannel | undefined
    try {
      channel = new BroadcastChannel(sessionChannelName)
      channel.onmessage = onChange
    } catch {
      channel = undefined
    }
    return () => {
      globalThis.removeEventListener(sessionChangedEvent, onChange)
      channel?.close()
    }
  }, [restore])

  // 前端到期主动退出（Mock 侧也会在每次校验时拒绝过期会话）
  const expiresAt = session?.expiresAt
  useEffect(() => {
    if (status !== 'authenticated' || !expiresAt) return
    const exit = () => {
      endIdentity()
      setNote('expired')
      setStatus('anonymous')
    }
    return scheduleSessionExpiry(expiresAt, exit)
  }, [status, expiresAt, endIdentity])

  const login = useCallback(async (account: string, password: string) => {
    const result = await apiRequest<LoginResult>(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account, password }),
    })
    // 新登录作废在途恢复响应，避免旧身份的迟到响应覆盖新会话
    endIdentity()
    writeSessionToken(result.token)
    setSession({ user: result.user, permissions: result.permissions, expiresAt: result.expiresAt })
    setNote(null)
    setStatus('authenticated')
  }, [endIdentity])

  const logout = useCallback(async () => {
    // 先发出携带现有会话的请求，再立即完成本地退出，刷新或网络波动都不会恢复这个身份。
    const revoke = readSessionToken()
      ? apiRequest<{ ok: boolean }>(logoutUrl, { method: 'POST', keepalive: true }).catch(() => undefined)
      : undefined
    endIdentity()
    setNote(null)
    setStatus('anonymous')
    await revoke
  }, [endIdentity])

  const value = useMemo<AuthValue>(() => ({
    status,
    user: session?.user ?? null,
    permissions: session?.permissions ?? [],
    note,
    login,
    logout,
    retryRestore,
    can: (permission) => canWithStatus(status, session?.permissions ?? [], permission),
  }), [status, session, note, login, logout, retryRestore])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
