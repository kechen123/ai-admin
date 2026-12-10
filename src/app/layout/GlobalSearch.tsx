import { useEffect, useId, useRef, useState } from 'react'
import type { KeyboardEvent, RefObject } from 'react'
import { Button, Modal } from '@douyinfe/semi-ui-19'
import { CornerDownLeft, Search } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { NavDisplayNode } from '@/app/routing/navigation'

function searchEntries(nodes: readonly NavDisplayNode[], sections: string[] = []): (NavDisplayNode & { path: string; section: string })[] {
  return nodes.flatMap((node) => {
    if (node.type === 'group') return searchEntries(node.children, [...sections, node.name])
    return node.path ? [{ ...node, path: node.path, section: sections.join(' / ') }] : []
  })
}

export function GlobalSearch({ tree, loading, main }: {
  tree: readonly NavDisplayNode[]
  loading: boolean
  main: RefObject<HTMLElement | null>
}) {
  const navigate = useNavigate()
  const [visible, setVisible] = useState(false)
  const [query, setQuery] = useState('')
  const [position, setPosition] = useState(0)
  const resultId = useId()
  const field = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const jumped = useRef(false)
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
  const results = searchEntries(tree).filter((entry) => {
    const content = `${entry.name} ${entry.section} ${entry.path}`.toLowerCase()
    return terms.every((term) => content.includes(term))
  })
  const active = Math.min(position, results.length - 1)

  function open(trigger: HTMLElement | null) {
    opener.current = trigger
    jumped.current = false
    setQuery('')
    setPosition(0)
    setVisible(true)
  }

  useEffect(() => {
    function shortcut(event: globalThis.KeyboardEvent) {
      if (event.isComposing || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 'k') return
      if ([...document.querySelectorAll('[role="dialog"]')].some((dialog) => dialog.getClientRects().length > 0)) return
      event.preventDefault()
      open(document.activeElement instanceof HTMLElement ? document.activeElement : null)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])

  useEffect(() => {
    if (!visible) return
    const frame = requestAnimationFrame(() => field.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [visible])

  useEffect(() => {
    if (!visible || active < 0) return
    document.getElementById(`${resultId}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, resultId, visible])

  function go(path: string) {
    jumped.current = true
    setVisible(false)
    void navigate(path)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || !results.length) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const offset = event.key === 'ArrowDown' ? 1 : -1
      setPosition((active + results.length + offset) % results.length)
    }
    if (event.key === 'Enter' && results[active]) {
      event.preventDefault()
      go(results[active].path)
    }
  }

  return (
    <>
      <Button className="admin-search-trigger" theme="outline" type="tertiary" aria-label="全局搜索"
        aria-keyshortcuts="Control+K Meta+K" icon={<Search size={16} aria-hidden="true" />}
        onClick={(event) => open(event.currentTarget)}>
        <span className="admin-search-trigger__label">搜索页面<kbd aria-hidden="true">{navigator.platform.startsWith('Mac') ? '⌘ K' : 'Ctrl K'}</kbd></span>
      </Button>
      <Modal className="admin-search" title="全局搜索" visible={visible} width="min(520px, calc(100vw - 24px))"
        footer={null} onCancel={() => setVisible(false)} afterClose={() => {
          const target = jumped.current ? main.current : opener.current
          if (target?.isConnected) {
            if (jumped.current) target.scrollTo({ top: 0 })
            target.focus({ preventScroll: true })
          }
        }}>
        <div className="admin-search__field">
          <Search size={18} aria-hidden="true" />
          <input ref={field} role="combobox" aria-label="搜索页面名称" aria-autocomplete="list"
            aria-expanded={Boolean(results.length)} aria-controls={resultId}
            aria-activedescendant={active >= 0 ? `${resultId}-${active}` : undefined}
            type="text" autoComplete="off" placeholder="输入页面、菜单分组或路径" value={query}
            onChange={(event) => { setQuery(event.target.value); setPosition(0) }} onKeyDown={onKeyDown} />
        </div>
        <ul id={resultId} role="listbox" aria-label="可访问页面" className="admin-search__results" hidden={!results.length}>
          {results.map(({ id, path, name, section, icon: Icon }, index) => (
            <li key={id} id={`${resultId}-${index}`} role="option" aria-selected={active === index}
              onMouseDown={(event) => event.preventDefault()} onClick={() => go(path)}>
              <Icon size={17} aria-hidden="true" />
              <span>{name}{section ? <small>{section}</small> : null}</span>
              {active === index ? <CornerDownLeft size={16} aria-hidden="true" /> : null}
            </li>
          ))}
        </ul>
        {results.length ? null : <p role="status" className="admin-search__empty">{loading ? '正在加载可访问页面…' : '没有找到匹配的页面。'}</p>}
        <div className="admin-search__hint">方向键选择 <span>Enter 打开</span><span>Esc 关闭</span></div>
      </Modal>
    </>
  )
}
