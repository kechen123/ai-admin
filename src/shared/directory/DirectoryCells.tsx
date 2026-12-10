import type { ReactNode } from 'react'
import { Tag } from '@douyinfe/semi-ui-19'
import './directory.css'

const dateFormat = new Intl.DateTimeFormat('zh-CN', {
  year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false,
})

export function DirectoryStatus({ active, children }: { active: boolean; children: ReactNode }) {
  return <Tag color={active ? 'green' : 'grey'}>{children}</Tag>
}

export function DirectoryDate({ value }: { value: string }) {
  return <span className="directory-table__number">{dateFormat.format(new Date(value))}</span>
}
