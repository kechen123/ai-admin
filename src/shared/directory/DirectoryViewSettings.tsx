import { useRef, useState } from 'react'
import { Button, Checkbox, Input, Modal } from '@douyinfe/semi-ui-19'
import { LayoutList } from 'lucide-react'
import type { DirectoryView, ViewColumns, useDirectoryPreferences } from './directoryViewPreference'

export function DirectoryViewSettings({ entity, columns, preferences, getCurrentQuery, onApply }: {
  entity: string
  columns: ViewColumns
  preferences: ReturnType<typeof useDirectoryPreferences>
  getCurrentQuery: () => string
  onApply: (view: DirectoryView) => void
}) {
  const trigger = useRef<HTMLSpanElement>(null)
  const { hidden, compact, views, update } = preferences
  const [visible, setVisible] = useState(false)
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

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
      <span ref={trigger}><Button type="tertiary" theme="borderless" icon={<LayoutList size={16} aria-hidden="true" />}
        onClick={() => setVisible(true)}>视图设置</Button></span>
      <Modal className="directory-views" title={`${entity}视图设置`} visible={visible} width="min(480px, calc(100vw - 24px))" footer={null}
        onCancel={() => setVisible(false)} afterClose={() => {
          setName('')
          setMessage('')
          trigger.current?.querySelector('button')?.focus({ preventScroll: true })
        }}>
        <fieldset className="directory-views__columns">
          <legend>显示列</legend>
          {Object.entries(columns).map(([key, label]) => (
            <Checkbox key={key} checked={!hidden.includes(key)} onChange={() => toggleColumn(key)}>{label}</Checkbox>
          ))}
        </fieldset>
        <p className="directory-views__hint">窗口较窄时优先显示主要列。</p>
        <Checkbox checked={compact} onChange={() => update((current) => ({ ...current, compact: !current.compact }))}>紧凑行高</Checkbox>
        <section className="directory-views__saved" aria-label="已保存视图">
          <h3>已保存视图</h3>
          {views.length ? <ul>
            {views.map((view) => (
              <li key={view.name}>
                <Button theme="borderless" aria-label={`应用视图 ${view.name}`} onClick={() => {
                  update((current) => ({ ...current, hidden: view.hidden, compact: view.compact }))
                  onApply(view)
                  setVisible(false)
                }}>{view.name}</Button>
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
      </Modal>
    </>
  )
}
