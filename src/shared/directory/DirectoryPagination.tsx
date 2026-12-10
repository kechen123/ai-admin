import { Button } from '@douyinfe/semi-ui-19'
import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react'

export function DirectoryPagination({ page, pageSize, total, onPage }: {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
}) {
  const last = Math.ceil(total / pageSize)
  const visible = new Set<number>([1, last])
  const center = Math.min(Math.max(page, 3), Math.max(last - 2, 3))
  for (let number = center - 1; number <= center + 1; number += 1) visible.add(number)
  const pages = [...visible].filter((number) => number > 0 && number <= last).sort((a, b) => a - b)

  return (
    <nav className="directory-pagination" aria-label="列表分页">
      <Button type="tertiary" theme="borderless" aria-label="上一页" disabled={page <= 1}
        icon={<ChevronLeft size={16} aria-hidden="true" />} onClick={() => onPage(page - 1)} />
      {pages.map((number, index) => {
        const previous = pages[index - 1]
        const active = page === number
        return <span className="directory-pagination__item" key={number}>
          {previous && number - previous > 1 ? (
            <Button type="tertiary" theme="borderless" aria-label={`跳到第 ${Math.floor((previous + number) / 2)} 页`}
              icon={<Ellipsis size={16} aria-hidden="true" />} onClick={() => onPage(Math.floor((previous + number) / 2))} />
          ) : null}
          <Button type={active ? 'primary' : 'tertiary'} theme={active ? 'light' : 'borderless'} aria-label={`第 ${number} 页`}
            aria-current={active ? 'page' : undefined} onClick={() => { if (!active) onPage(number) }}>{number}</Button>
        </span>
      })}
      <Button type="tertiary" theme="borderless" aria-label="下一页" disabled={page >= last}
        icon={<ChevronRight size={16} aria-hidden="true" />} onClick={() => onPage(page + 1)} />
    </nav>
  )
}
