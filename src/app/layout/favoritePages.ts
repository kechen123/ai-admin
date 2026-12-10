import { readPreference, useBrowserPreference, writePreference } from '@/shared/browser/browserPreference'

const keyFor = (userId: string) => `ai-admin:favorite-pages:${userId}`

function parseFavorites(raw: string | null): string[] {
  try {
    const items: unknown = JSON.parse(raw ?? '[]')
    return Array.isArray(items) ? [...new Set(items.filter((item): item is string => typeof item === 'string'))] : []
  } catch {
    return []
  }
}

export function useFavoritePages(userId?: string) {
  const raw = useBrowserPreference(keyFor(userId ?? ''))
  return userId ? parseFavorites(raw) : []
}

export function toggleFavoritePage(userId: string, path: string) {
  const key = keyFor(userId)
  const current = parseFavorites(readPreference(key))
  const updated = current.includes(path) ? current.filter((item) => item !== path) : [...current, path]
  writePreference(key, JSON.stringify(updated))
}
