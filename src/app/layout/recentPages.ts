const storagePrefix = 'ai-admin:recent-pages:'
const maxRecent = 4

export function readRecentPages(userId: string) {
  try {
    const entries: unknown = JSON.parse(sessionStorage.getItem(`${storagePrefix}${userId}`) ?? '[]')
    return Array.isArray(entries) ? entries.filter((path): path is string => typeof path === 'string').slice(0, maxRecent) : []
  } catch {
    return []
  }
}

export function rememberPage(userId: string, path: string) {
  try {
    const recent = [path, ...readRecentPages(userId).filter((entry) => entry !== path)].slice(0, maxRecent)
    sessionStorage.setItem(`${storagePrefix}${userId}`, JSON.stringify(recent))
  } catch {
    // 存储不可用时，导航照常工作。
  }
}
