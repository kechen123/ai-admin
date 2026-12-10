import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { FocusEvent, KeyboardEvent } from 'react'
import { ChevronRight } from 'lucide-react'
import { ancestorIds, collectParentMap, resolveTabEntry } from './categoryHierarchy'
import type { CategoryNode } from './categoryHierarchy'
import './categories.css'

const allId = 'all'

interface CategoryTreeProps {
  tree: CategoryNode[]
  /** 选中的节点 ID；'all' 表示全部分类 */
  selectedId: string
  onSelect: (id: string) => void
}

function flattenVisible(tree: CategoryNode[], expanded: ReadonlySet<string>) {
  const rows: { node: CategoryNode | null; depth: number }[] = [{ node: null, depth: 1 }]
  const walk = (nodes: CategoryNode[], depth: number) => {
    for (const node of nodes) {
      rows.push({ node, depth })
      if (expanded.has(node.id)) walk(node.children, depth + 1)
    }
  }
  walk(tree, 1)
  return rows
}

/**
 * 分类树面板：role=tree 语义、节点可访问名称、选中与展开状态，
 * 支持鼠标点选、展开/折叠按钮与方向键操作。
 * 仅在选中节点或其祖先路径变化时补齐展开（换父级展开新祖先、手动折叠保持折叠）；
 * Tab 入口从可见节点推导，焦点目标失效时回退到可见祖先 / 可见选中项 /「全部分类」。
 */
export function CategoryTree({ tree, selectedId, onSelect }: CategoryTreeProps) {
  const treeId = useId()
  const containerRef = useRef<HTMLUListElement>(null)
  const parentOf = useMemo(() => collectParentMap(tree), [tree])
  const [tabPreference, setTabPreference] = useState<string | null>(null)
  const lastTreeFocus = useRef<string | null>(null)

  // 展开状态与「已补齐的选中链」一起存放：链不变时不补齐，用户手动折叠保持折叠
  //（渲染期调整模式，同 DirectoryFilterBar 的 draft 同步）。初始 key 为空哨兵，
  // 首次渲染照常补齐（深链接进入时展开选中节点的祖先）
  const revealKey = `${selectedId}|${selectedId === allId ? '' : ancestorIds(parentOf, selectedId).join(',')}`
  const [expansion, setExpansion] = useState<{ key: string; ids: ReadonlySet<string> }>(() => ({
    key: '',
    ids: new Set(tree.filter((node) => node.children.length).map((node) => node.id)),
  }))
  if (expansion.key !== revealKey) {
    const missing = selectedId === allId ? [] : ancestorIds(parentOf, selectedId).filter((id) => !expansion.ids.has(id))
    setExpansion({ key: revealKey, ids: missing.length ? new Set([...expansion.ids, ...missing]) : expansion.ids })
  }
  const expanded = expansion.ids

  const rows = useMemo(() => flattenVisible(tree, expanded), [tree, expanded])
  const visibleIds = useMemo(() => new Set(rows.map((row) => (row.node ? row.node.id : allId))), [rows])
  const tabEntry = resolveTabEntry(tabPreference, visibleIds, selectedId, parentOf)

  // 折叠或刷新数据后：实际焦点仍在树内（或树内焦点随节点移除丢失到 body）时恢复到有效节点；
  // 焦点在其他区域时保留其焦点
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const active = document.activeElement as HTMLElement | null
    const activeItem = active?.closest?.('[role="treeitem"]')?.getAttribute('data-id') ?? null
    const inTree = Boolean(active && active !== document.body && container.contains(active))
    const lostFromTree = (!active || active === document.body) && lastTreeFocus.current !== null
    const stale = (activeItem !== null && !visibleIds.has(activeItem))
      || (lostFromTree && lastTreeFocus.current !== null && !visibleIds.has(lastTreeFocus.current))
    if ((inTree || lostFromTree) && stale) {
      container.querySelector<HTMLElement>(`[data-id="${CSS.escape(tabEntry)}"]`)?.focus({ preventScroll: true })
      lastTreeFocus.current = tabEntry
    }
  }, [visibleIds, tabEntry])

  function toggle(node: CategoryNode) {
    setExpansion((current) => {
      const next = new Set(current.ids)
      if (next.has(node.id)) next.delete(node.id)
      else next.add(node.id)
      return { key: current.key, ids: next }
    })
  }

  function focusRow(id: string) {
    setTabPreference(id)
    containerRef.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true })
  }

  function onFocusCapture(event: FocusEvent<HTMLUListElement>) {
    const id = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')?.dataset.id
    if (id) lastTreeFocus.current = id
  }

  function onKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    const item = (event.target as HTMLElement).closest<HTMLElement>('[role="treeitem"]')
    const currentId = item?.dataset.id
    if (!currentId) return
    const ids = rows.map((row) => (row.node ? row.node.id : allId))
    const index = ids.indexOf(currentId)
    const node = rows[index]?.node ?? null
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = ids[index + (event.key === 'ArrowDown' ? 1 : -1)]
      if (next) focusRow(next)
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      if (node && node.children.length && !expanded.has(node.id)) toggle(node)
      else if (node && node.children.length) focusRow(node.children[0].id)
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault()
      if (node && node.children.length && expanded.has(node.id)) toggle(node)
      else {
        const parent = node ? (parentOf.get(node.id) ?? null) : null
        if (parent) focusRow(parent)
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onSelect(currentId)
    }
  }

  return (
    <ul className="cat-tree" role="tree" aria-label="分类树" id={treeId} ref={containerRef}
      onFocusCapture={onFocusCapture} onKeyDown={onKeyDown}>
      {rows.map(({ node, depth }) => {
        const id = node ? node.id : allId
        const label = node ? node.name : '全部分类'
        const collapsible = Boolean(node?.children.length)
        const isOpen = collapsible && expanded.has(id)
        return (
          <li key={id} className="cat-tree__item" role="treeitem" data-id={id}
            aria-label={label} aria-level={depth} aria-selected={selectedId === id}
            aria-expanded={collapsible ? isOpen : undefined}
            tabIndex={tabEntry === id ? 0 : -1}
            style={{ paddingInlineStart: `calc(${depth - 1} * var(--space-5))` }}
            onClick={() => { setTabPreference(id); onSelect(id) }}>
            {collapsible ? (
              <button type="button" className="cat-tree__toggle" tabIndex={-1}
                aria-label={`${isOpen ? '折叠' : '展开'} ${label}`}
                onClick={(event) => { event.stopPropagation(); if (node) toggle(node) }}>
                <ChevronRight size={14} aria-hidden="true" className={isOpen ? 'cat-tree__chevron--open' : undefined} />
              </button>
            ) : (
              <span className="cat-tree__toggle cat-tree__toggle--leaf" aria-hidden="true" />
            )}
            <span className="cat-tree__name" title={label}>{label}</span>
          </li>
        )
      })}
    </ul>
  )
}
