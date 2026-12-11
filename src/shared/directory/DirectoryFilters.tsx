import { useEffect, useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Input, Select } from '@douyinfe/semi-ui-19'
import { ChevronDown, ListFilter, Search, X } from 'lucide-react'
import type { DirectoryFilters, DirectorySelectFilter } from './directoryQuery'
import './directory.css'

interface DirectoryFilterBarProps<V extends string> {
  entity: string
  keywordLabel: string
  /** NoInfer：泛型只由 select 推断，applied 只消费结果 */
  applied: NoInfer<DirectoryFilters<V>>
  statuses: Record<string, string>
  /** 业务模块传入的可选下拉条件（如商品分类） */
  select?: DirectorySelectFilter<V>
  showApplied?: boolean
  /** 工具栏内嵌模式，分类和状态移入可展开区域。 */
  tools?: ReactNode
  onApply: (filters: DirectoryFilters<V>) => void
}

export function DirectoryFilterBar<V extends string = never>({ entity, keywordLabel, applied, statuses, select, showApplied, tools, onApply }: DirectoryFilterBarProps<V>) {
  const appliedKey = JSON.stringify([applied.keyword, applied.status, select && applied[select.param]])
  const appliedValues = {
    keyword: applied.keyword,
    status: applied.status,
    ...(select && { [select.param]: applied[select.param] }),
  } as DirectoryFilters<V>
  const [draft, setDraft] = useState({ key: appliedKey, ...appliedValues })
  if (draft.key !== appliedKey) setDraft({ key: appliedKey, ...appliedValues })
  const statusLabelId = useId()
  const selectLabelId = useId()
  const panelId = useId()
  const [open, setOpen] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const filterTrigger = useRef<HTMLSpanElement>(null)
  const advanced = tools !== undefined
  const { keyword, status } = draft
  const selectValue = select ? (draft[select.param] ?? select.defaultValue) : ''
  const appliedOption = select?.options.find((option) => option.value === applied[select.param])
  const appliedFilters = [
    ...(applied.keyword ? [{ label: `关键词：${applied.keyword}`, reset: { keyword: '' } }] : []),
    ...(applied.status !== 'all' ? [{ label: statuses[applied.status], reset: { status: 'all' } }] : []),
    ...(select && appliedOption ? [{ label: appliedOption.label, reset: { [select.param]: select.defaultValue } }] : []),
  ]
  useEffect(() => {
    if (open) panel.current?.querySelector<HTMLElement>('[role="combobox"]')?.focus()
  }, [open])

  function closePanel() {
    setOpen(false)
    filterTrigger.current?.querySelector('button')?.focus({ preventScroll: true })
  }

  function reset() {
    const blank = { keyword: '', status: 'all', ...(select && { [select.param]: select.defaultValue }) } as DirectoryFilters<V>
    setDraft({ key: appliedKey, ...blank })
    onApply(blank)
    if (advanced) filterTrigger.current?.querySelector('button')?.focus({ preventScroll: true })
  }

  const search = (
    <Input className="directory-filters__keyword" aria-label={keywordLabel} placeholder={`搜索${keywordLabel}`}
        prefix={<Search size={15} aria-hidden="true" />} value={keyword}
        onChange={(value) => setDraft((current) => ({ ...current, keyword: value }))} showClear />
  )
  const fields = (
    <>
      {select ? (
        <div className="directory-filters__field">
          <span id={selectLabelId} hidden={!advanced}>{select.label}</span>
          <Select aria-labelledby={selectLabelId} className="directory-filters__select" value={selectValue}
            onSelect={(value) => setDraft((current) => ({ ...current, [select.param]: String(value) }))}
            optionList={[{ value: select.defaultValue, label: select.allLabel }, ...select.options]} />
        </div>
      ) : null}
      <div className="directory-filters__field">
        <span id={statusLabelId} hidden={!advanced}>{entity}状态</span>
        <Select aria-labelledby={statusLabelId} className="directory-filters__select" value={status}
          onSelect={(value) => setDraft((current) => ({ ...current, status: String(value) }))}
          optionList={[{ value: 'all', label: '全部状态' }, ...Object.entries(statuses).map(([value, label]) => ({ value, label }))]} />
      </div>
    </>
  )
  const submit = <Button htmlType="submit" theme="outline">{advanced ? '应用筛选' : '搜索'}</Button>
  return (
    <form className={advanced ? 'directory-filters directory-filters--toolbar' : 'directory-filters'}
      aria-label={`${entity}筛选`} onSubmit={(event) => {
        event.preventDefault()
        const useDraft = !advanced || open
        onApply({
          ...appliedValues,
          keyword: keyword.trim(),
          status: useDraft ? status : applied.status,
          ...(select && { [select.param]: useDraft ? selectValue : applied[select.param] }),
        })
        if (open) closePanel()
      }}>
      {advanced ? (
        <>
          <div className="directory-filters__search-tools">
            {search}
            <span ref={filterTrigger}><Button theme="outline" type="tertiary" aria-expanded={open} aria-controls={panelId}
              icon={<ListFilter size={16} aria-hidden="true" />} onClick={() => {
                if (open) closePanel()
                else {
                  setDraft({ ...appliedValues, keyword, key: appliedKey })
                  setOpen(true)
                }
              }}>
              筛选 <ChevronDown size={14} aria-hidden="true" />
            </Button></span>
          </div>
          <div className="directory-filters__tools">{tools}</div>
          <div id={panelId} ref={panel} hidden={!open} className="directory-filters__panel"
            role="group" aria-label="筛选条件" onKeyDown={(event) => {
              if (event.key === 'Escape' && !event.defaultPrevented
                && !(event.target as HTMLElement).closest('[role="combobox"][aria-expanded="true"]')) closePanel()
            }}>
            {fields}
            {submit}
          </div>
        </>
      ) : <>{search}{fields}{submit}<Button type="tertiary" theme="borderless" onClick={reset}>重置</Button></>}
      {showApplied && appliedFilters.length ? (
        <DirectoryAppliedFilters filters={appliedFilters.map(({ label, reset }) => ({
          key: Object.keys(reset)[0], label, onRemove: () => {
            onApply({ ...appliedValues, ...reset })
            if (advanced) filterTrigger.current?.querySelector('button')?.focus({ preventScroll: true })
          },
        }))} onReset={advanced ? reset : undefined} />
      ) : null}
    </form>
  )
}

export function DirectoryAppliedFilters({ filters, onReset }: {
  filters: readonly { key: string; label: string; onRemove: () => void }[]
  onReset?: () => void
}) {
  if (!filters.length) return null
  return (
    <div className="directory-filters__applied" role="group" aria-label="已生效筛选">
      {filters.map(({ key, label, onRemove }) => (
        <Button key={key} size="small" type="tertiary" aria-label={`移除筛选：${label}`}
          icon={<X size={13} aria-hidden="true" />} iconPosition="right" onClick={onRemove}>{label}</Button>
      ))}
      {onReset ? <Button size="small" type="tertiary" theme="borderless" onClick={onReset}>重置筛选</Button> : null}
    </div>
  )
}
