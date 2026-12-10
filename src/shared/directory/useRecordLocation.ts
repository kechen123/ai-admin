import { useRef } from 'react'
import type { MouseEvent, RefObject } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { restoreDirectoryFocus } from './directoryFocus'

export function useRecordLocation(param: string, fallback: RefObject<HTMLElement | null>) {
  const navigate = useNavigate()
  const { state, hash } = useLocation()
  const [params] = useSearchParams()
  const opener = useRef<HTMLAnchorElement>(null)

  function destination(id: string | null) {
    const next = new URLSearchParams(params)
    if (id) next.set(param, id)
    else next.delete(param)
    return { search: next.toString(), hash }
  }

  return {
    id: params.get(param),
    link(id: string, name: string) {
      return {
        to: destination(id),
        state: { fromDirectory: param },
        'aria-label': `查看详情 ${name}`,
        onClick: (event: MouseEvent<HTMLAnchorElement>) => { opener.current = event.currentTarget },
      }
    },
    onClose() {
      if (state?.fromDirectory === param) void navigate(-1)
      else void navigate(destination(null), { replace: true })
    },
    onAfterClose() {
      restoreDirectoryFocus(opener.current, fallback.current)
    },
  }
}
