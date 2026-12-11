import { useId } from 'react'
import { Select } from '@douyinfe/semi-ui-19'
import type { ListQuery } from '@/shared/query/listQuery'

export function DirectorySortSelect({ entity, query, options: extra, dateLabels = ['最近更新', '最早更新'], size = 'small', onChange }: {
  entity: string
  query: Pick<ListQuery, 'sort' | 'order'>
  options: { value: string; label: string }[]
  dateLabels?: [newest: string, oldest: string]
  size?: 'small' | 'default'
  onChange: (sort: Pick<ListQuery, 'sort' | 'order'>) => void
}) {
  const label = useId()
  const options = [{ value: 'updatedAt:desc', label: dateLabels[0] }, { value: 'updatedAt:asc', label: dateLabels[1] }, ...extra]
  const selected = `${query.sort}:${query.order}`
  return (
    <div className="directory-sort">
      <span id={label} hidden>{entity}排序</span>
      <Select aria-labelledby={label} size={size} optionList={options}
        value={options.some((option) => option.value === selected) ? selected : undefined} placeholder="选择排序"
        onSelect={(value) => {
          const [sort, order] = String(value).split(':')
          onChange({ sort, order: order === 'asc' ? 'asc' : 'desc' })
        }} />
    </div>
  )
}
