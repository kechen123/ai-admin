import { useRef } from 'react'
import type { ComponentProps, ReactNode, RefObject } from 'react'
import { Button, Dropdown } from '@douyinfe/semi-ui-19'
import { Ellipsis, Plus } from 'lucide-react'
import { DirectoryViewSettings } from './DirectoryViewSettings'
import { preventDuplicateMenuActivation } from './directoryFocus'

interface DirectoryListActionsProps {
  entity: string
  sort: ReactNode
  viewSettings?: Omit<ComponentProps<typeof DirectoryViewSettings>, 'entity' | 'toolbar' | 'afterSwitch'>
  addRef: RefObject<HTMLDivElement | null>
  onAdd?: (button: HTMLElement) => void
  onReset?: (button: HTMLElement) => void
}

export function DirectoryListActions({ entity, sort, viewSettings, addRef, onAdd, onReset }: DirectoryListActionsProps) {
  const more = useRef<HTMLSpanElement>(null)
  return (
    <>
      {viewSettings ? <DirectoryViewSettings entity={entity} {...viewSettings} toolbar afterSwitch={sort} /> : sort}
      {onReset ? (
        <span ref={more}>
          <Dropdown trigger="click" position="bottomRight" clickToHide render={<Dropdown.Menu>
            <Dropdown.Item type="danger" onKeyDown={preventDuplicateMenuActivation} onClick={() => {
              const button = more.current?.querySelector('button')
              if (button) onReset(button)
            }}>恢复演示数据</Dropdown.Item>
          </Dropdown.Menu>}>
            <Button type="tertiary" theme="borderless" icon={<Ellipsis size={16} aria-hidden="true" />}
              aria-label={`更多${entity}操作`} onKeyDown={preventDuplicateMenuActivation}>更多</Button>
          </Dropdown>
        </span>
      ) : null}
      <div ref={addRef}>
        {onAdd ? <Button type="primary" theme="solid" icon={<Plus size={16} aria-hidden="true" />}
          onClick={(event) => onAdd(event.currentTarget)}>新增{entity}</Button> : null}
      </div>
    </>
  )
}
