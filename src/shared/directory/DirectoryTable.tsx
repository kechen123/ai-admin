import { useId } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Button, Empty, Select, Skeleton } from '@douyinfe/semi-ui-19'
import { pageSizes } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'
import { DirectoryPagination } from './DirectoryPagination'
import './directory.css'

interface DirectoryTableProps {
  entity: string
  totalLabel: string
  total: number | undefined
  query: ListQuery
  busy: boolean
  toolbar?: ReactNode
  /** 试点使用合并工具栏，总数随分页展示。 */
  header?: ReactNode
  batchActions?: ReactNode
  sectionRef?: RefObject<HTMLElement | null>
  sticky?: boolean
  compactRows?: boolean
  children: ReactNode
  onPage: (page: number) => void
  onPageSize: (pageSize: number) => void
}

export function DirectoryTable({ entity, totalLabel, total, query, busy, toolbar, header, batchActions, sectionRef,
  sticky, compactRows, children, onPage, onPageSize }: DirectoryTableProps) {
  const sizeLabelId = useId()
  const className = ['directory-table', header && 'directory-table--with-header',
    header && batchActions && 'directory-table--with-batch-actions',
    sticky && 'directory-table--sticky', compactRows && 'directory-table--compact'].filter(Boolean).join(' ')
  const rangeEnd = Math.min(query.page * query.pageSize, total ?? 0)
  const rangeStart = (query.page - 1) * query.pageSize + 1
  const status = <span role="status">{busy ? `正在${total === undefined ? '加载' : '更新'}${entity}…`
    : total === undefined ? `${entity}列表暂不可用` : `共 ${total} ${totalLabel}`}</span>
  return (
    <section ref={sectionRef} className={className} aria-label={`${entity}列表`} aria-busy={busy}>
      {header ?? (
        <div className="directory-toolbar">{batchActions ?? status}{toolbar}</div>
      )}
      <div className="directory-table__scroll">{children}</div>
      {total !== undefined || header ? (
        <div className="directory-table__footer">
          {header ? <div className="directory-table__count">{batchActions ?? <>
            {!busy && rangeEnd >= rangeStart ? <span>第 {rangeStart}–{rangeEnd} 条，</span> : null}
            {status}
          </>}</div> : null}
          {total !== undefined ? <div className="directory-table__pagination">
            <DirectoryPagination total={total} page={query.page} pageSize={query.pageSize} onPage={onPage} />
            <span id={sizeLabelId} hidden>每页条数</span>
            <Select aria-labelledby={sizeLabelId} value={query.pageSize} onSelect={(value) => onPageSize(Number(value))}
              optionList={pageSizes.map((value) => ({ value, label: `每页条数：${value}` }))} />
          </div> : null}
        </div>
      ) : null}
    </section>
  )
}

export function DirectoryEmpty({ entity, error, filtered, loading, onRetry, onClear }: {
  entity: string; error: boolean; filtered: boolean; onRetry: () => void
  onClear?: () => void
  loading?: boolean
}) {
  if (loading) return <div aria-hidden="true" className="directory-table__empty">
    <Skeleton loading placeholder={<Skeleton.Paragraph rows={5} />} />
  </div>
  return error ? (
    <div className="directory-table__empty">
      <p role="alert">{entity}列表加载失败。</p>
      <Button onClick={onRetry}>重试</Button>
    </div>
  ) : (
    <Empty className="directory-table__empty" description={filtered ? `未找到符合条件的${entity}` : `暂无${entity}`}>
      {filtered && onClear ? <Button onClick={onClear}>清除筛选</Button> : null}
    </Empty>
  )
}
