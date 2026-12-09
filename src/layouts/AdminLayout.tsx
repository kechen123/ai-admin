import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { Button } from '@douyinfe/semi-ui-19'
import { ChevronRight } from 'lucide-react'
import { findActiveRoute } from '../app/routes'
import { useNavModel } from '../app/navigation'
import { useAuth } from '../app/authContext'
import {
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from './sidebarPreference'
import { Sidebar } from './Sidebar'
import './AdminLayout.css'

function AccountArea() {
  const { status, user, logout } = useAuth()
  if (status !== 'authenticated' || !user) return null
  return (
    <div className="admin-topbar__account">
      <span className="admin-topbar__user" title={user.name}>{user.name}</span>
      <Button theme="borderless" type="tertiary" onClick={() => void logout()}>退出</Button>
    </div>
  )
}

export function AdminLayout() {
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() =>
    readSidebarCollapsed(undefined, window.matchMedia('(max-width: 700px)').matches),
  )

  const activeRoute = findActiveRoute(location.pathname)
  // 顶栏标题与侧栏、文档标题共用解析后的菜单数据（无菜单项时回退注册标题）
  const { titleFor } = useNavModel()
  const pageTitle = titleFor(location.pathname)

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
          <AccountArea />
        </header>
        <main className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
