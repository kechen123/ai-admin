import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { ChevronRight } from 'lucide-react'
import { findActiveRoute } from '../app/routes'
import {
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from './sidebarPreference'
import { Sidebar } from './Sidebar'
import './AdminLayout.css'

export function AdminLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState<boolean>(() => readSidebarCollapsed())

  const activeRoute = findActiveRoute(location.pathname)
  const pageTitle = activeRoute?.title ?? '页面不存在'

  useEffect(() => {
    document.title = `${pageTitle} · 后台工作台`
  }, [pageTitle])

  const handleToggleCollapsed = () => {
    setCollapsed((previous) => {
      const next = !previous
      writeSidebarCollapsed(next)
      return next
    })
  }

  return (
    <div className={collapsed ? 'admin-shell admin-shell--collapsed' : 'admin-shell'}>
      <Sidebar collapsed={collapsed} activePath={activeRoute?.path} onToggle={handleToggleCollapsed} />
      <div className="admin-main">
        <header className="admin-topbar">
          <span className="admin-topbar__section">工作台</span>
          <ChevronRight size={14} aria-hidden="true" />
          <span className="admin-topbar__title">{pageTitle}</span>
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
