import type { KeyboardEvent } from 'react'

export function restoreDirectoryFocus(opener: HTMLElement | null, fallback: HTMLElement | null) {
  const target = opener?.isConnected && !opener.matches(':disabled')
    ? opener : (fallback?.querySelector('button') ?? fallback?.closest<HTMLElement>('main'))
  target?.focus({ preventScroll: true })
}

// Semi dispatches a click for these keys. The browser's default action can
// otherwise activate the newly focused button after a menu item opens a dialog.
export function preventDuplicateMenuActivation(event: KeyboardEvent) {
  if (event.key === 'Enter' || event.key === ' ') event.preventDefault()
}
