import { ChevronRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Tooltip } from '@douyinfe/semi-ui-19'
import { Link } from 'react-router-dom'
import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { useNavModel } from '@/app/routing/navigation'
import type { NavDisplayNode } from '@/app/routing/navigation'
import './Sidebar.css'

interface SidebarProps {
  collapsed: boolean
  activePath: string | undefined
  onToggle: () => void
  onNavigate?: () => void
}

function BrandMark() {
  return (
    <svg
      className="admin-sidebar__logo"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      aria-hidden="true"
      focusable="false"
    >
      <rect width="24" height="24" rx="6" fill="var(--color-action-primary, var(--color-primary))" />
      <rect x="5" y="5" width="6" height="6" rx="1.5" fill="#ffffff" />
      <rect x="13" y="5" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.85" />
      <rect x="5" y="13" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.85" />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.7" />
    </svg>
  )
}

function containsPage(node: NavDisplayNode, path: string): boolean {
  return node.path === path || node.children.some((child) => containsPage(child, path))
}

function NavGroup({ node, collapsed, activePath, children }: {
  node: NavDisplayNode
  collapsed: boolean
  activePath: string | undefined
  children: ReactNode
}) {
  const childrenId = useId()
  const activeChildPath = activePath && containsPage(node, activePath) ? activePath : undefined
  const [state, setState] = useState({ activeChildPath, expanded: true })

  // 导航到分组内的页面时展开祖先，用户仍可手动收起当前分组。
  if (state.activeChildPath !== activeChildPath) {
    setState({ activeChildPath, expanded: activeChildPath ? true : state.expanded })
  }
  const childrenHidden = !collapsed && !state.expanded

  return (
    <div className="admin-nav__group">
      {collapsed ? null : (
        <div className="admin-nav__item">
          <button
            type="button"
            className="admin-nav__link admin-nav__group-toggle"
            aria-controls={childrenId}
            aria-expanded={state.expanded}
            data-current-branch={Boolean(activeChildPath) && childrenHidden}
            onClick={() => setState((current) => ({ ...current, expanded: !current.expanded }))}
          >
            <node.icon size={16} strokeWidth={2} aria-hidden="true" />
            <span className="admin-nav__label">{node.name}</span>
            <ChevronRight className="admin-nav__chevron" size={14} aria-hidden="true" />
          </button>
        </div>
      )}
      <div id={childrenId} className="admin-nav__children" inert={childrenHidden}>
        <div className="admin-nav__child-list">{children}</div>
      </div>
    </div>
  )
}

export function Sidebar({ collapsed, activePath, onToggle, onNavigate }: SidebarProps) {
  // 侧栏与顶栏、文档标题共用解析后的菜单数据（同一份持久化菜单树）
  const { tree } = useNavModel()
  const maybeTooltip = (content: string, node: ReactNode) =>
    collapsed ? (
      <Tooltip content={content} position="right">
        {node}
      </Tooltip>
    ) : (
      node
    )

  const renderNode = (node: NavDisplayNode): ReactNode => {
    if (node.type === 'group') {
      return (
        <NavGroup key={node.id} node={node} collapsed={collapsed} activePath={activePath}>
          {node.children.map(renderNode)}
        </NavGroup>
      )
    }
    const isActive = node.path === activePath
    const link = (
      <Link
        to={node.path ?? '/'}
        onClick={onNavigate ? (event) => {
          if (!event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey) onNavigate()
        } : undefined}
        className={isActive ? 'admin-nav__link admin-nav__link--active' : 'admin-nav__link'}
        aria-current={isActive ? 'page' : undefined}
        aria-label={collapsed ? node.name : undefined}
      >
        <node.icon size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
        {collapsed ? null : <span className="admin-nav__label">{node.name}</span>}
      </Link>
    )
    return (
      <div className="admin-nav__item" key={node.id}>
        {maybeTooltip(node.name, link)}
      </div>
    )
  }

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand">
        <BrandMark />
        {collapsed ? null : <span className="admin-sidebar__name">后台工作台</span>}
      </div>

      <nav className="admin-nav" aria-label="主导航">
        {tree.map(renderNode)}
      </nav>

      <div className="admin-sidebar__footer">
        <Tooltip content="展开侧栏" position="right" condition={collapsed}>
          <button
            type="button"
            className="admin-sidebar__toggle"
            onClick={onToggle}
            aria-expanded={!collapsed}
            aria-label={collapsed ? '展开侧栏' : '收起侧栏'}
          >
            {collapsed ? (
              <PanelLeftOpen size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
            ) : (
              <PanelLeftClose size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
            )}
            {collapsed ? null : <span className="admin-sidebar__toggle-label">收起侧栏</span>}
          </button>
        </Tooltip>
      </div>
    </aside>
  )
}
