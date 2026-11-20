import { useId, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Banner, Button, Empty, Input, Pagination, Select, Tag } from '@douyinfe/semi-ui-19'
import { Plus, Search } from 'lucide-react'
import { pageSizes } from '../../app/demoList'
import type { ListQuery } from '../../app/demoList'
import { isDemoDataEnabled } from '../../mocks'
import { useDemoMocking } from '../../mocks/useDemoMocking'
import type { DirectoryFilters, DirectorySelectFilter } from './useDirectoryList'
import './directory.css'

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})

interface DirectoryPageProps {
  entity: string
  children: ReactNode
}

function DemoDirectory({ entity, children }: DirectoryPageProps) {
  const ready = useDemoMocking()
  if (ready) return children
  return <DirectoryAvailability entity={entity} starting={ready === undefined} />
}

function DirectoryAvailability({ entity, starting }: { entity: string; starting?: boolean }) {
  return (
    <>
      <header className="page__header"><h1 className="page__title">{entity}管理</h1></header>
      {starting ? <p role="status">正在启动演示数据服务…</p> : (
        <Banner type={isDemoDataEnabled ? 'warning' : 'info'} closeIcon={null}
          description={isDemoDataEnabled
            ? '演示数据服务启动失败。请检查浏览器是否允许注册 Service Worker，然后刷新页面。'
            : `${entity}列表在演示模式中可用。请运行 npm run dev，或执行 npm run build:demo 后预览。`} />
      )}
    </>
  )
}

export function DirectoryPage({ entity, children }: DirectoryPageProps) {
  return (
    <div className="page directory-page">
      {isDemoDataEnabled ? <DemoDirectory entity={entity}>{children}</DemoDirectory> : <DirectoryAvailability entity={entity} />}
    </div>
  )
}

interface DirectoryHeaderProps {
  entity: string
  addRef: RefObject<HTMLDivElement | null>
  /** 主操作（新增）可选：无权限时不提供，按钮隐藏 */
  onAdd?: (button: HTMLElement) => void
  /** 次操作（如「恢复演示数据」）可选：不提供时只保留主操作 */
  onReset?: (button: HTMLElement) => void
}

export function DirectoryHeader({ entity, addRef, onAdd, onReset }: DirectoryHeaderProps) {
  return (
    <header className="page__header directory-header">
      <h1 className="page__title">{entity}管理</h1>
      <div className="directory-header__actions">
        {onReset ? (
          <Button theme="borderless" type="tertiary" onClick={(event) => onReset(event.currentTarget)}>恢复演示数据</Button>
        ) : null}
        <div ref={addRef}>
          {onAdd ? (
            <Button type="primary" theme="solid" icon={<Plus size={16} aria-hidden="true" />}
              onClick={(event) => onAdd(event.currentTarget)}>新增{entity}</Button>
          ) : null}
        </div>
      </div>
    </header>
  )
}

interface DirectoryFilterBarProps<V extends string> {
  entity: string
  keywordLabel: string
  /** NoInfer：泛型只由 select 推断，applied 只消费结果 */
  applied: NoInfer<DirectoryFilters<V>>
  statuses: Record<string, string>
  /** 业务模块传入的可选下拉条件（如商品分类） */
  select?: DirectorySelectFilter<V>
  onApply: (filters: DirectoryFilters<V>) => void
}

export function DirectoryFilterBar<V extends string = never>({ entity, keywordLabel, applied, statuses, select, onApply }: DirectoryFilterBarProps<V>) {
  const appliedKey = JSON.stringify([applied.keyword, applied.status, select && applied[select.param]])
  const [draft, setDraft] = useState({ key: appliedKey, ...applied })
  if (draft.key !== appliedKey) setDraft({ key: appliedKey, ...applied })
  const statusLabelId = useId()
  const selectLabelId = useId()
  const { keyword, status } = draft
  const selectValue = select ? (draft[select.param] ?? select.defaultValue) : ''
  return (
    <form className="directory-filters" aria-label={`${entity}筛选`} onSubmit={(event) => {
      event.preventDefault()
      onApply({ keyword: keyword.trim(), status, ...(select && { [select.param]: selectValue }) } as DirectoryFilters<V>)
    }}>
      <Input className="directory-filters__keyword" aria-label={keywordLabel} placeholder={`搜索${keywordLabel}`}
        prefix={<Search size={15} aria-hidden="true" />} value={keyword}
        onChange={(value) => setDraft((current) => ({ ...current, keyword: value }))} showClear />
      {select ? (
        <>
          <span id={selectLabelId} hidden>{select.label}</span>
          <Select aria-labelledby={selectLabelId} className="directory-filters__select" value={selectValue}
            onSelect={(value) => setDraft((current) => ({ ...current, [select.param]: String(value) }))}
            optionList={[{ value: select.defaultValue, label: select.allLabel }, ...select.options]} />
        </>
      ) : null}
      <span id={statusLabelId} hidden>{entity}状态</span>
      <Select aria-labelledby={statusLabelId} className="directory-filters__select" value={status}
        onSelect={(value) => setDraft((current) => ({ ...current, status: String(value) }))}
        optionList={[{ value: 'all', label: '全部状态' }, ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]} />
      <Button htmlType="submit" theme="outline">搜索</Button>
      <Button type="tertiary" theme="borderless" onClick={() => {
        const blank = { keyword: '', status: 'all', ...(select && { [select.param]: select.defaultValue }) } as DirectoryFilters<V>
        setDraft({ key: appliedKey, ...blank })
        onApply(blank)
      }}>重置</Button>
    </form>
  )
}

interface DirectoryTableProps {
  entity: string
  totalLabel: string
  total: number
  query: ListQuery
  busy: boolean
  toolbar?: ReactNode
  children: ReactNode
  onPage: (page: number) => void
  onPageSize: (pageSize: number) => void
}

export function DirectoryTable({ entity, totalLabel, total, query, busy, toolbar, children, onPage, onPageSize }: DirectoryTableProps) {
  const sizeLabelId = useId()
  return (
    <section className="directory-table" aria-label={`${entity}列表`} aria-busy={busy}>
      {toolbar}
      <div className="directory-table__scroll">{children}</div>
      <div className="directory-table__footer">
        <span>共 {total} {totalLabel}</span>
        <div className="directory-table__pagination">
          <Pagination total={total} currentPage={query.page} pageSize={query.pageSize} onPageChange={onPage} />
          <span id={sizeLabelId} hidden>每页条数</span>
          <Select aria-labelledby={sizeLabelId} value={query.pageSize} onSelect={(value) => onPageSize(Number(value))}
            optionList={pageSizes.map((value) => ({ value, label: `每页条数：${value}` }))} />
        </div>
      </div>
    </section>
  )
}

export function DirectoryEmpty({ entity, error, filtered, onRetry }: {
  entity: string; error: boolean; filtered: boolean; onRetry: () => void
}) {
  return error ? (
    <div className="directory-table__empty">
      <p role="alert">{entity}列表加载失败。</p>
      <Button onClick={onRetry}>重试</Button>
    </div>
  ) : <Empty className="directory-table__empty" description={filtered ? `未找到符合条件的${entity}` : `暂无${entity}`} />
}

export function RowActions({ name, disabled, extra, onEdit, onDelete }: {
  name: string
  disabled: boolean
  /** 通用扩展位：业务行内附加操作（如启停、配置权限） */
  extra?: ReactNode
  /** 编辑 / 删除可选：无权限时不提供，按钮隐藏 */
  onEdit?: (button: HTMLElement) => void
  onDelete?: (button: HTMLElement) => void
}) {
  return (
    <div className="directory-table__actions">
      {extra}
      {onEdit ? (
        <Button theme="borderless" aria-label={`编辑 ${name}`} disabled={disabled}
          onClick={(event) => onEdit(event.currentTarget)}>编辑</Button>
      ) : null}
      {onDelete ? (
        <Button theme="borderless" type="danger" aria-label={`删除 ${name}`} disabled={disabled}
          onClick={(event) => onDelete(event.currentTarget)}>删除</Button>
      ) : null}
    </div>
  )
}

export function DirectoryStatus({ active, children }: { active: boolean; children: ReactNode }) {
  return <Tag color={active ? 'green' : 'grey'}>{children}</Tag>
}

export function DirectoryDate({ value }: { value: string }) {
  return <span className="directory-table__number">{dateFormat.format(new Date(value))}</span>
}
