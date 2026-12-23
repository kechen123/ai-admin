import { useRef } from 'react'
import type { ReactNode } from 'react'
import { Button, Dropdown } from '@douyinfe/semi-ui-19'
import { ChevronDown } from 'lucide-react'
import { preventDuplicateMenuActivation } from './directoryFocus'
import './directory.css'

export function RowActions({ name, disabled, extra, onEdit, onDelete, deleteInMenu = false }: {
  name: string
  disabled: boolean
  /** 通用扩展位：业务行内附加操作（如启停、配置权限） */
  extra?: ReactNode
  /** 编辑 / 删除可选：无权限时不提供，按钮隐藏 */
  onEdit?: (button: HTMLElement) => void
  onDelete?: (button: HTMLElement) => void
  deleteInMenu?: boolean
}) {
  const more = useRef<HTMLSpanElement>(null)
  return (
    <div className={deleteInMenu ? 'directory-table__actions directory-table__actions--menu' : 'directory-table__actions'}>
      {onEdit ? (
        <Button theme="borderless" aria-label={`编辑 ${name}`} disabled={disabled}
          onClick={(event) => onEdit(event.currentTarget)}>编辑</Button>
      ) : null}
      {extra}
      {onDelete && (deleteInMenu ? (
        <span ref={more}>
          <Dropdown trigger="click" position="bottomRight" clickToHide render={
            <Dropdown.Menu>
              <Dropdown.Item type="danger" onKeyDown={preventDuplicateMenuActivation} onClick={() => {
                const button = more.current?.querySelector('button')
                if (button) onDelete(button)
              }}>删除</Dropdown.Item>
            </Dropdown.Menu>
          }>
            <Button theme="borderless" type="primary" aria-label={`更多操作 ${name}`} disabled={disabled}
              onKeyDown={preventDuplicateMenuActivation}>更多<ChevronDown size={14} aria-hidden="true" /></Button>
          </Dropdown>
        </span>
      ) : (
        <Button theme="borderless" type="danger" aria-label={`删除 ${name}`} disabled={disabled}
          onClick={(event) => onDelete(event.currentTarget)}>删除</Button>
      ))}
    </div>
  )
}
