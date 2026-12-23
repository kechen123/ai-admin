import { useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Checkbox, Dropdown, Input, Modal } from '@douyinfe/semi-ui-19'
import { ChevronDown, Columns3, LayoutList } from 'lucide-react'
import type { DirectoryView, ViewColumns, useDirectoryPreferences } from './directoryViewPreference'
import { preventDuplicateMenuActivation } from './directoryFocus'

export function DirectoryViewSettings({ entity, columns, preferences, getCurrentQuery, onApply, toolbar = false, afterSwitch }: {
  entity: string
  columns: ViewColumns
  preferences: ReturnType<typeof useDirectoryPreferences>
  getCurrentQuery: () => string
  onApply: (view: DirectoryView) => void
  toolbar?: boolean
  afterSwitch?: ReactNode
}) {
  const trigger = useRef<HTMLSpanElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const columnTrigger = useRef<HTMLSpanElement>(null)
  const { hidden, compact, views, update } = preferences
  const [dialog, setDialog] = useState<{ kind: 'views' | 'columns'; visible: boolean }>({ kind: 'views', visible: false })
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const currentQuery = toolbar ? getCurrentQuery() : undefined
  const currentView = toolbar ? views.find((view) => view.query === currentQuery
    && view.compact === compact && view.hidden.length === hidden.length
    && view.hidden.every((column) => hidden.includes(column))) : undefined

  function open(which: 'views' | 'columns') {
    returnFocus.current = which === 'columns' ? columnTrigger.current : trigger.current
    setDialog({ kind: which, visible: true })
  }

  function close() {
    setDialog((current) => ({ ...current, visible: false }))
  }

  function apply(view: DirectoryView) {
    update((current) => ({ ...current, hidden: view.hidden, compact: view.compact }))
    onApply(view)
    if (dialog.visible) close()
    else {
      // 用户可能在列设置退出动画结束前已应用视图，关闭回调应沿用最新目标。
      returnFocus.current = trigger.current
      trigger.current?.querySelector('button')?.focus({ preventScroll: true })
    }
  }

  function toggleColumn(column: string) {
    update((current) => ({
      ...current,
      hidden: current.hidden.includes(column) ? current.hidden.filter((item) => item !== column) : [...current.hidden, column],
    }))
  }

  function save() {
    const normalized = name.trim()
    if (!normalized) {
      setMessage('请输入视图名称。')
      return
    }
    if (views.some((view) => view.name === normalized)) {
      setMessage('已存在同名视图，请换一个名称。')
      return
    }
    const query = getCurrentQuery()
    update((current) => ({
      ...current, views: [...current.views, { name: normalized, query, hidden: current.hidden, compact: current.compact }],
    }))
    setName('')
    setMessage(`已保存视图「${normalized}」。`)
  }

  return (
    <>
      <span ref={trigger} className={toolbar ? 'directory-views__switch' : undefined}>
        {toolbar ? (
          <Dropdown trigger="click" position="bottomRight" clickToHide render={
            <Dropdown.Menu className="directory-views__menu">
              <Dropdown.Item onKeyDown={preventDuplicateMenuActivation}
                onClick={() => apply({ name: '', query: '', hidden: [], compact: false })}>默认视图</Dropdown.Item>
              {views.map((view) => (
                <Dropdown.Item key={view.name} active={view === currentView}
                  onKeyDown={preventDuplicateMenuActivation}
                  onClick={() => apply(view)}><span className="directory-views__option-name">{view.name}</span></Dropdown.Item>
              ))}
              <Dropdown.Divider />
              <Dropdown.Item onKeyDown={preventDuplicateMenuActivation} onClick={() => open('views')}>保存或管理视图</Dropdown.Item>
            </Dropdown.Menu>
          }>
            <Button type="tertiary" theme="outline" aria-label="个人视图" icon={<LayoutList size={16} aria-hidden="true" />}
              onKeyDown={preventDuplicateMenuActivation}>
              <span className="directory-views__switch-name" title={currentView?.name}>{currentView?.name ?? '个人视图'}</span>
              <ChevronDown size={14} aria-hidden="true" />
            </Button>
          </Dropdown>
        ) : (
          <Button type="tertiary" theme="borderless" icon={<LayoutList size={16} aria-hidden="true" />}
            onClick={() => open('views')}>视图设置</Button>
        )}
      </span>
      {afterSwitch}
      {toolbar ? <span ref={columnTrigger}><Button type="tertiary" theme="outline" icon={<Columns3 size={16} aria-hidden="true" />}
        onClick={() => open('columns')}>列设置</Button></span> : null}
      <Modal className="directory-views" title={dialog.kind === 'columns' ? `${entity}列设置` : `${entity}视图设置`}
        visible={dialog.visible} width="min(480px, calc(100vw - 24px))" footer={null}
        onCancel={close} afterClose={() => {
          setName('')
          setMessage('')
          returnFocus.current?.querySelector('button')?.focus({ preventScroll: true })
        }}>
        {!toolbar || dialog.kind === 'columns' ? <>
        <fieldset className="directory-views__columns">
          <legend>显示列</legend>
          {Object.entries(columns).map(([key, label]) => (
            <Checkbox key={key} checked={!hidden.includes(key)} onChange={() => toggleColumn(key)}>{label}</Checkbox>
          ))}
        </fieldset>
        <p className="directory-views__hint">窗口较窄时优先显示主要列。</p>
        <Checkbox checked={compact} onChange={() => update((current) => ({ ...current, compact: !current.compact }))}>紧凑行高</Checkbox>
        </> : null}
        {dialog.kind === 'views' ? <>
        <section className="directory-views__saved" aria-label="已保存视图">
          <h3>已保存视图</h3>
          {views.length ? <ul>
            {views.map((view) => (
              <li key={view.name}>
                {toolbar ? <span>{view.name}</span> :
                  <Button theme="borderless" aria-label={`应用视图 ${view.name}`} onClick={() => apply(view)}>{view.name}</Button>}
                <Button theme="borderless" type="tertiary" aria-label={`移除视图 ${view.name}`} onClick={() => {
                  update((current) => ({
                    ...current, views: current.views.filter((item) => item.name !== view.name),
                  }))
                  setMessage(`已移除视图「${view.name}」。`)
                }}>移除</Button>
              </li>
            ))}
          </ul> : <p>还没有保存的视图。</p>}
        </section>
        <form className="directory-views__form" aria-label="保存当前视图" onSubmit={(event) => {
          event.preventDefault()
          save()
        }}>
          <Input aria-label="视图名称" placeholder="给当前筛选、排序和列设置命名" maxLength={32} value={name}
            onChange={(value) => { setName(value); setMessage('') }} />
          <Button type="primary" theme="solid" htmlType="submit">保存视图</Button>
        </form>
        {message ? <p className="directory-views__feedback" role="status">{message}</p> : null}
        </> : null}
      </Modal>
    </>
  )
}
