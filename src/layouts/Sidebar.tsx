import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { Tooltip } from '@douyinfe/semi-ui-19'
import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'
import { appRoutes } from '../app/routes'
import { useAuth } from '../app/authContext'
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
  const { can } = useAuth()
  // 侧栏入口按 Mock 返回的有效权限收口（页面访问、菜单可见和操作同源）
  const items = appRoutes.filter((route) => can(route.permission))
  const maybeTooltip = (content: string, node: ReactNode) =>
    collapsed ? (
      <Tooltip content={content} position="right">
        {node}
      </Tooltip>
    ) : (
      node
    )

  return (
    <aside className="admin-sidebar">
      <div className="admin-sidebar__brand">
        <BrandMark />
        {collapsed ? null : <span className="admin-sidebar__name">后台工作台</span>}
      </div>

      <nav className="admin-nav" aria-label="主导航">
        {items.map((route) => {
          const isActive = route.path === activePath
          const link = (
            <Link
              to={route.path}
              className={isActive ? 'admin-nav__link admin-nav__link--active' : 'admin-nav__link'}
              aria-current={isActive ? 'page' : undefined}
              aria-label={collapsed ? route.title : undefined}
            >
              <route.icon size={16} strokeWidth={2} aria-hidden="true" focusable="false" />
              {collapsed ? null : <span className="admin-nav__label">{route.title}</span>}
            </Link>
          )
          return (
            <div className="admin-nav__item" key={route.path}>
              {maybeTooltip(route.title, link)}
            </div>
          )
        })}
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
