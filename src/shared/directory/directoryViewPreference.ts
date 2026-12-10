import { readPreference, useBrowserPreference, writePreference } from '@/shared/browser/browserPreference'
import { listSearchParams } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'
import { normalizeDirectoryQuery } from './directoryQuery'
import type { DirectoryConditions } from './directoryQuery'

export type ViewColumns = Readonly<Record<string, string>>

export interface DirectoryView {
  name: string
  query: string
  hidden: string[]
  compact: boolean
}

interface DirectoryPreferences {
  hidden: string[]
  compact: boolean
  views: DirectoryView[]
}

function parseHidden(value: unknown, columns: ViewColumns): string[] {
  return Array.isArray(value) ? value.filter((item): item is string =>
    typeof item === 'string' && Object.hasOwn(columns, item)) : []
}

function parsePreferences(raw: string | null, columns: ViewColumns): DirectoryPreferences {
  try {
    const prefs = JSON.parse(raw ?? 'null') as Partial<DirectoryPreferences> | null
    const candidates = Array.isArray(prefs?.views) ? prefs.views : []
    const views = candidates.flatMap((view) => {
      if (!view || typeof view.name !== 'string' || typeof view.query !== 'string') return []
      return [{ name: view.name, query: view.query, hidden: parseHidden(view.hidden, columns), compact: view.compact === true }]
    })
    return { hidden: parseHidden(prefs?.hidden, columns), compact: prefs?.compact === true, views }
  } catch {
    return { hidden: [], compact: false, views: [] }
  }
}

export function useDirectoryPreferences(namespace: string, owner: string | undefined, columns: ViewColumns) {
  const key = `ai-admin:${namespace}-views:${owner ?? ''}`
  const raw = useBrowserPreference(key)
  return {
    ...parsePreferences(owner ? raw : null, columns),
    update(change: (current: DirectoryPreferences) => DirectoryPreferences) {
      if (owner) writePreference(key, JSON.stringify(change(parsePreferences(readPreference(key), columns))))
    },
  }
}

export function saveViewQuery(query: ListQuery & Record<string, string | number>) {
  const params = listSearchParams(query)
  params.delete('page')
  params.delete('scenario')
  return params.toString()
}

export function readViewQuery<Extra extends Record<string, string> = {}>(
  raw: string, statuses: Record<string, string>, conditions?: DirectoryConditions<Extra>,
) {
  const { scenario: _scenario, ...query } = normalizeDirectoryQuery(new URLSearchParams(raw), statuses, conditions)
  return { ...query, page: 1 }
}
