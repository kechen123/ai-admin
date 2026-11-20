import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Tooltip } from '@douyinfe/semi-ui-19'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useNavModel } from '../app/navigation'
import type { NavDisplayNode } from '../app/navigation'
import './Sidebar.css'

interface SidebarProps {
  collapsed: boolean
  activePath: string | undefined
  onToggle: () => void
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
      <rect width="24" height="24" rx="6" fill="var(--color-primary)" />
      <rect x="5" y="5" width="6" height="6" rx="1.5" fill="#ffffff" />
      <rect x="13" y="5" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.85" />
      <rect x="5" y="13" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.85" />
      <rect x="13" y="13" width="6" height="6" rx="1.5" fill="#ffffff" opacity="0.7" />
    </svg>
  )
}

export function Sidebar({ collapsed, activePath, onToggle }: SidebarProps) {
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
      // 隐藏父节点时整棵子树已收起；无可见子项的组不占导航
      return (
        <div className="admin-nav__group" key={node.id}>
          {collapsed ? null : <div className="admin-nav__group-label">{node.name}</div>}
          {node.children.map(renderNode)}
        </div>
      )
    }
    const isActive = node.path === activePath
    const link = (
      <Link
        to={node.path ?? '/'}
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
        {maybeTooltip(
          collapsed ? '展开侧栏' : '收起侧栏',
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
          </button>,
        )}
      </div>
    </aside>
  )
}
