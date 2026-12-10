import { useLayoutEffect } from 'react'
import { readPreference, useBrowserPreference, writePreference } from '@/shared/browser/browserPreference'

const themeKey = 'ai-admin:theme-mode'
const mediaQuery = '(prefers-color-scheme: dark)'

export const themeLabels = { system: '跟随系统', light: '浅色模式', dark: '深色模式' } as const
export type ThemeMode = keyof typeof themeLabels

function readMode(value: string | null): ThemeMode {
  return value === 'light' || value === 'dark' ? value : 'system'
}

function applyTheme(mode: ThemeMode, systemDark: boolean) {
  const theme = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode
  document.documentElement.dataset.theme = theme
  document.body.setAttribute('theme-mode', theme)
}

export function initializeTheme() {
  applyTheme(readMode(readPreference(themeKey)), window.matchMedia(mediaQuery).matches)
}

export function setThemeMode(mode: ThemeMode) {
  writePreference(themeKey, mode === 'system' ? null : mode)
}

export function useThemeMode() {
  return readMode(useBrowserPreference(themeKey))
}

export function useApplyTheme() {
  const mode = useThemeMode()
  useLayoutEffect(() => {
    const media = window.matchMedia(mediaQuery)
    const update = () => applyTheme(mode, media.matches)
    update()
    if (mode !== 'system') return
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [mode])
}
