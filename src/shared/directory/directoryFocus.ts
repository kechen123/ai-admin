export function restoreDirectoryFocus(opener: HTMLElement | null, fallback: HTMLElement | null) {
  const target = opener?.isConnected && !opener.matches(':disabled')
    ? opener : (fallback?.querySelector('button') ?? fallback?.closest<HTMLElement>('main'))
  target?.focus({ preventScroll: true })
}
