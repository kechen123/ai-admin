import { useId, useState } from 'react'
import { Button, Input, Select } from '@douyinfe/semi-ui-19'
import { Search, X } from 'lucide-react'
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
  onApply: (filters: DirectoryFilters<V>) => void
}

export function DirectoryFilterBar<V extends string = never>({ entity, keywordLabel, applied, statuses, select, showApplied, onApply }: DirectoryFilterBarProps<V>) {
  const appliedKey = JSON.stringify([applied.keyword, applied.status, select && applied[select.param]])
  const [draft, setDraft] = useState({ key: appliedKey, ...applied })
  if (draft.key !== appliedKey) setDraft({ key: appliedKey, ...applied })
  const statusLabelId = useId()
  const selectLabelId = useId()
  const { keyword, status } = draft
  const selectValue = select ? (draft[select.param] ?? select.defaultValue) : ''
  const appliedOption = select?.options.find((option) => option.value === applied[select.param])
  const appliedFilters = [
    ...(applied.keyword ? [{ label: `关键词：${applied.keyword}`, reset: { keyword: '' } }] : []),
    ...(applied.status !== 'all' ? [{ label: statuses[applied.status], reset: { status: 'all' } }] : []),
    ...(select && appliedOption ? [{ label: appliedOption.label, reset: { [select.param]: select.defaultValue } }] : []),
  ]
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
      {showApplied && appliedFilters.length ? (
        <DirectoryAppliedFilters filters={appliedFilters.map(({ label, reset }) => ({
          key: Object.keys(reset)[0], label, onRemove: () => onApply({ ...applied, ...reset }),
        }))} />
      ) : null}
    </form>
  )
}

export function DirectoryAppliedFilters({ filters }: {
  filters: readonly { key: string; label: string; onRemove: () => void }[]
}) {
  if (!filters.length) return null
  return (
    <div className="directory-filters__applied" role="group" aria-label="已生效筛选">
      {filters.map(({ key, label, onRemove }) => (
        <Button key={key} size="small" type="tertiary" aria-label={`移除筛选：${label}`}
          icon={<X size={13} aria-hidden="true" />} iconPosition="right" onClick={onRemove}>{label}</Button>
      ))}
    </div>
  )
}
