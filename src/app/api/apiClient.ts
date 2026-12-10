import { ApiError } from '@/shared/http/ApiError'
import { readSessionToken, sessionChangedEvent, sessionHeaderName, sessionUrl } from '@/app/auth/session'

/** 统一附加演示会话标识（仅当前标签页保存的标识） */
function withSession(token: string | null, options?: RequestInit): RequestInit {
  if (!token) return options ?? {}
  const headers = new Headers(options?.headers)
  headers.set(sessionHeaderName, token)
  return { ...options, headers }
}

function notifySessionInvalidated() {
  globalThis.dispatchEvent?.(new CustomEvent(sessionChangedEvent, { detail: { reason: 'invalidated' } }))
}

export async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const token = readSessionToken()
  const response = await fetch(url, withSession(token, options))
  if (!response.ok) {
    const error = await response.json().catch(() => null)
    // 会话校验由调用方处理，业务请求只通知发起时的会话重新校验。
    if (response.status === 401 && url !== sessionUrl && token && token === readSessionToken()) {
      notifySessionInvalidated()
    }
    throw new ApiError(
      error?.message ?? '请求失败，请重试。',
      error?.field,
      response.status,
      typeof error?.reason === 'string' ? error.reason : undefined,
    )
  }
  return response.json() as Promise<T>
}

export function sendJson<T>(url: string, method: 'POST' | 'PATCH', body?: unknown) {
  return apiRequest<T>(url, {
    method,
    ...(body === undefined ? {} : {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
}
