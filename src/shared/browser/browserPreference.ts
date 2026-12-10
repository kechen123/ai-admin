import { useCallback, useSyncExternalStore } from 'react'

const changeEvent = 'ai-admin:preference-change'
const temporary = new Map<string, string | null>()

export function readPreference(key: string) {
  if (temporary.has(key)) return temporary.get(key) ?? null
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writePreference(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
    temporary.delete(key)
  } catch {
    temporary.set(key, value)
  }
  window.dispatchEvent(new CustomEvent(changeEvent, { detail: key }))
}

export function useBrowserPreference(key: string) {
  const subscribe = useCallback((notify: () => void) => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === key || event.key === null) notify()
    }
    const onChange = (event: Event) => {
      if ((event as CustomEvent<string>).detail === key) notify()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener(changeEvent, onChange)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener(changeEvent, onChange)
    }
  }, [key])
  const read = useCallback(() => readPreference(key), [key])
  return useSyncExternalStore(subscribe, read)
}
