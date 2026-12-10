import { sessionChangedEvent, sessionChannelName } from '@/app/auth/session'

/**
 * 会话刷新通知：启用角色、权限、用户状态或角色关联变化后调用。
 * 同一标签页经 CustomEvent 立即刷新，同源其他标签页经 BroadcastChannel 刷新，
 * 正在使用的会话因此能反映撤权。
 */

export function announceSessionChange() {
  globalThis.dispatchEvent?.(new CustomEvent(sessionChangedEvent, { detail: { reason: 'data' } }))
  try {
    new BroadcastChannel(sessionChannelName).postMessage({ type: 'changed' })
  } catch {
    // 浏览器不支持 BroadcastChannel 时退化为当前标签页刷新
  }
}
