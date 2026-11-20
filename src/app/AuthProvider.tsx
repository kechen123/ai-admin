import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { isDemoDataEnabled, startDemoMocking } from '../mocks'
import { ApiError, apiRequest, sendJson } from './apiClient'
import { AuthContext, canWithStatus } from './authContext'
import type { AuthStatus, AuthValue } from './authContext'
import {
  clearSessionToken, loginUrl, logoutUrl, readSessionToken, sessionChangedEvent, sessionChannelName,
  sessionUrl, writeSessionToken,
} from './session'
import type { LoginResult, SessionInfo, SessionRestoreReason } from './session'

export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient()
  const [session, setSession] = useState<SessionInfo | null>(null)
  const [status, setStatus] = useState<AuthStatus>(isDemoDataEnabled ? 'starting' : 'plain')
  const [note, setNote] = useState<SessionRestoreReason | null>(null)
  const sessionRef = useRef<SessionInfo | null>(null)
  const statusRef = useRef<AuthStatus>(status)

  useEffect(() => {
    sessionRef.current = session
    statusRef.current = status
  }, [session, status])

  /** 清理前一身份的查询与界面状态，避免待完成请求重新带回旧数据 */
  const clearIdentityCaches = useCallback(() => {
    void client.cancelQueries()
    client.clear()
  }, [client])

  /** 从 Mock 恢复 / 刷新会话（刷新期间保留当前界面，失败时按原因退出） */
  const restore = useCallback(async () => {
    try {
      const info = await apiRequest<SessionInfo>(sessionUrl)
      const previousId = sessionRef.current?.user.id
      if (previousId && previousId !== info.user.id) clearIdentityCaches()
      setSession(info)
      setNote(null)
      setStatus('authenticated')
    } catch (error) {
      // 仅权威响应（Mock 返回的状态）才改变会话状态；
      // 请求被中止（页面导航）或网络异常不清理会话标识
      if (!(error instanceof ApiError)) return
      clearSessionToken()
      setSession(null)
      clearIdentityCaches()
      setStatus('anonymous')
      if (error.reason === 'expired') setNote('expired')
      else setNote('invalid')
    }
  }, [clearIdentityCaches])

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
    const remaining = Date.parse(expiresAt) - Date.now()
    const exit = () => {
      clearSessionToken()
      setSession(null)
      clearIdentityCaches()
      setNote('expired')
      setStatus('anonymous')
    }
    if (!(remaining > 0)) {
      exit()
      return
    }
    const timer = setTimeout(exit, remaining)
    return () => clearTimeout(timer)
  }, [status, expiresAt, clearIdentityCaches])

  const login = useCallback(async (account: string, password: string) => {
    const result = await apiRequest<LoginResult>(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ account, password }),
    })
    writeSessionToken(result.token)
    clearIdentityCaches()
    setSession({ user: result.user, permissions: result.permissions, expiresAt: result.expiresAt })
    setNote(null)
    setStatus('authenticated')
  }, [clearIdentityCaches])

  const logout = useCallback(async () => {
    const token = readSessionToken()
    try {
      if (token) await sendJson<{ ok: boolean }>(logoutUrl, 'POST')
    } catch {
      // 退出以本地清理为准，请求失败不阻塞
    }
    clearSessionToken()
    clearIdentityCaches()
    setSession(null)
    setNote(null)
    setStatus('anonymous')
  }, [clearIdentityCaches])

  const value = useMemo<AuthValue>(() => ({
    status,
    user: session?.user ?? null,
    permissions: session?.permissions ?? [],
    note,
    login,
    logout,
    can: (permission) => canWithStatus(status, session?.permissions ?? [], permission),
  }), [status, session, note, login, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
