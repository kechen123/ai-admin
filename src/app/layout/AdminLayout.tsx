import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Button, Dropdown } from '@douyinfe/semi-ui-19'
import { ChevronRight, Star } from 'lucide-react'
import { findActiveRoute } from '@/app/routing/routeRegistry'
import { findNavTrail, navPages, useNavModel } from '@/app/routing/navigation'
import { useAuth } from '@/app/auth/authContext'
import {
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from './sidebarPreference'
import { Sidebar } from './Sidebar'
import { AccountMenu } from './AccountMenu'
import { GlobalSearch } from './GlobalSearch'
import { toggleFavoritePage, useFavoritePages } from './favoritePages'
import { rememberPage } from './recentPages'
import './AdminLayout.css'

export function AdminLayout() {
  const location = useLocation()
  const navigate = useNavigate()
  const main = useRef<HTMLElement>(null)
  const shell = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(() =>
    readSidebarCollapsed(undefined, window.matchMedia('(max-width: 700px)').matches),
  )
  const [narrow, setNarrow] = useState(() => window.matchMedia('(max-width: 600px)').matches)
  const overlay = narrow && !collapsed

  const activeRoute = findActiveRoute(location.pathname)
  const { user } = useAuth()
  // 顶栏标题与侧栏、文档标题共用解析后的菜单数据（无菜单项时回退注册标题）
  const { tree, titleFor, loading } = useNavModel()
  const pageTitle = titleFor(location.pathname)
  const groups = activeRoute ? findNavTrail(tree, activeRoute.path).filter((node) => node.type === 'group') : []
  const favorites = useFavoritePages(user?.id)
  const current = navPages(tree).find((page) => page.path === activeRoute?.path)
  const favoritePath = current?.path && current.path !== '/' ? current.path : null
  const bookmarked = Boolean(favoritePath && favorites.includes(favoritePath))

  useEffect(() => {
    document.title = `${pageTitle} · 后台工作台`
  }, [pageTitle])

  useEffect(() => {
    const media = window.matchMedia('(max-width: 600px)')
    const update = () => setNarrow(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])

  useEffect(() => {
    const path = activeRoute?.path
    if (user && path && path !== '/' && navPages(tree).some((page) => page.path === path)) rememberPage(user.id, path)
  }, [activeRoute, tree, user])

  const setSidebarCollapsed = useCallback((next: boolean) => {
    setCollapsed(next)
    writeSidebarCollapsed(next)
  }, [])

  const closeOverlay = useCallback(() => {
    setSidebarCollapsed(true)
    shell.current?.querySelector<HTMLElement>('.admin-sidebar__toggle')?.focus({ preventScroll: true })
  }, [setSidebarCollapsed])

  useEffect(() => {
    if (!overlay) return
    const sidebar = shell.current?.querySelector('.admin-sidebar')
    if (sidebar && !sidebar.contains(document.activeElement)) {
      sidebar.querySelector<HTMLElement>('.admin-sidebar__toggle')?.focus({ preventScroll: true })
    }
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') closeOverlay() }
    window.addEventListener('keydown', onEscape)
    return () => window.removeEventListener('keydown', onEscape)
  }, [closeOverlay, overlay])

  return (
    <div ref={shell} className={collapsed ? 'admin-shell admin-shell--collapsed' : 'admin-shell'}>
      {overlay ? null : <button type="button" className="admin-skip" onClick={() => main.current?.focus()}>跳到主要内容</button>}
      <Sidebar collapsed={collapsed} activePath={activeRoute?.path} onToggle={() => setSidebarCollapsed(!collapsed)}
        onNavigate={overlay ? closeOverlay : undefined} />
      {overlay ? <button type="button" className="admin-nav-backdrop" aria-label="关闭导航" onClick={closeOverlay} /> : null}
      <div className="admin-main" inert={overlay}>
        <header className="admin-topbar">
          <nav aria-label="当前位置" className="admin-breadcrumb">
            <Link className="admin-breadcrumb__parent" to="/" aria-label="工作台首页">工作台</Link>
            {groups.map((group) => <div key={group.id} className="admin-breadcrumb__parent">
              <ChevronRight size={14} aria-hidden="true" />
              <Dropdown trigger="click" position="bottomLeft" render={<Dropdown.Menu>
                {navPages(group.children).map((page) => <Dropdown.Item key={page.id} active={page.path === activeRoute?.path}
                  onClick={() => { if (page.path) void navigate(page.path) }}>{page.name}</Dropdown.Item>)}
              </Dropdown.Menu>}>
                <Button size="small" theme="borderless" type="tertiary" aria-label={`打开${group.name}页面列表`}>{group.name}</Button>
              </Dropdown>
            </div>)}
            <ChevronRight className="admin-breadcrumb__parent" size={14} aria-hidden="true" />
            <span className="admin-topbar__title" aria-current="page">{pageTitle}</span>
          </nav>
          <div className="admin-topbar__tools">
            <GlobalSearch tree={tree} loading={loading} main={main} />
            {user && favoritePath ? (
              <Button theme="borderless" type="tertiary" aria-label={bookmarked ? '取消收藏当前页面' : '收藏当前页面'}
                aria-pressed={bookmarked} icon={<Star size={17} aria-hidden="true" />}
                onClick={() => toggleFavoritePage(user.id, favoritePath)} />
            ) : null}
            <AccountMenu />
          </div>
        </header>
        <main ref={main} tabIndex={-1} className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
