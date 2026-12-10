/**
 * 侧栏折叠偏好（localStorage）。
 * 键名带项目命名空间；存储不可用或值异常时使用调用方的默认值。
 */

export const SIDEBAR_PREFERENCE_KEY = 'ai-admin:sidebar-collapsed'

export const DEFAULT_SIDEBAR_COLLAPSED = false

export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
}

function getLocalStorage(): StorageLike | null {
  try {
    return window.localStorage
  } catch {
    // 隐私模式 / 存储被禁用时访问即抛错
    return null
  }
}

/** 读取侧栏折叠偏好；已保存的选择优先于视口默认值。 */
export function readSidebarCollapsed(storage?: StorageLike, fallback = DEFAULT_SIDEBAR_COLLAPSED): boolean {
  const store = storage ?? getLocalStorage()
  if (!store) return fallback
  try {
    const raw = store.getItem(SIDEBAR_PREFERENCE_KEY)
    if (raw === 'true') return true
    if (raw === 'false') return false
    return fallback
  } catch {
    return fallback
  }
}

/** 保存侧栏折叠偏好；存储不可用或写入失败时静默忽略，不影响交互。 */
export function writeSidebarCollapsed(collapsed: boolean, storage?: StorageLike): void {
  const store = storage ?? getLocalStorage()
  if (!store) return
  try {
    store.setItem(SIDEBAR_PREFERENCE_KEY, collapsed ? 'true' : 'false')
  } catch {
    // 写入失败时保持默认行为
  }
}
