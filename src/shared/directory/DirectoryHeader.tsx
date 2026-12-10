import type { ReactNode, RefObject } from 'react'
import { Button } from '@douyinfe/semi-ui-19'
import { Plus } from 'lucide-react'
import './directory.css'

interface DirectoryHeaderProps {
  entity: string
  addRef: RefObject<HTMLDivElement | null>
  tools?: ReactNode
  /** 主操作（新增）可选：无权限时不提供，按钮隐藏 */
  onAdd?: (button: HTMLElement) => void
  /** 次操作（如「恢复演示数据」）可选：不提供时只保留主操作 */
  onReset?: (button: HTMLElement) => void
}

export function DirectoryHeader({ entity, addRef, tools, onAdd, onReset }: DirectoryHeaderProps) {
  return (
    <header className="page__header directory-header">
      <h1 className="page__title">{entity}管理</h1>
      <div className="directory-header__actions">
        {tools}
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
