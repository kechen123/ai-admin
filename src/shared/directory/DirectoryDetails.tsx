import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { Banner, Button, SideSheet, Skeleton } from '@douyinfe/semi-ui-19'
import { useQuery } from '@tanstack/react-query'
import { ApiError } from '@/shared/http/ApiError'

export interface DirectoryDetailsLocation {
  id: string | null
  onClose: () => void
  onAfterClose: () => void
}

export function DirectoryDetails<Row extends { name: string }>({ entity, id, onClose, onAfterClose, queryKey, fetch, children }:
 DirectoryDetailsLocation & { entity: string; queryKey: readonly string[]; fetch: (id: string, signal: AbortSignal) => Promise<Row>;
   children: (row: Row) => ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null)
  const detail = useQuery({
    queryKey: [...queryKey, id], queryFn: ({ signal }) => fetch(id!, signal), enabled: Boolean(id), retry: false,
  })
  useEffect(() => {
    if (!id) return
    const frame = requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
    return () => cancelAnimationFrame(frame)
  }, [id])

  const title = `${entity}详情`
  const missing = detail.error instanceof ApiError && detail.error.status === 404
  return (
    <SideSheet title={title} aria-label={title} visible={Boolean(id)} width="min(480px, 100vw)"
      closeOnEsc maskClosable={false} onCancel={onClose}
      afterVisibleChange={(shown) => { if (!shown) onAfterClose() }}
      footer={<div className="directory-editor__actions"><Button onClick={onClose}>返回列表</Button></div>}>
      <h2 ref={heading} tabIndex={-1} className="directory-detail__name">{detail.data?.name ?? `${entity}信息`}</h2>
      {detail.isError ? (
        <div className="directory-detail__error">
          <Banner type="danger" closeIcon={null} description={missing ? `该${entity}已不存在。` : `${title}加载失败。`} />
          {missing ? null : <Button onClick={() => void detail.refetch()}>重试</Button>}
        </div>
      ) : detail.data ? <dl className="directory-detail__fields">{children(detail.data)}</dl>
        : <div role="status" aria-label={`正在加载${title}`}><Skeleton loading placeholder={<Skeleton.Paragraph rows={4} />} /></div>}
    </SideSheet>
  )
}
