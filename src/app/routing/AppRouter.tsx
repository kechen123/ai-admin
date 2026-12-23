import { lazy, Suspense } from 'react'
import type { ComponentType, ReactNode } from 'react'
import { Button } from '@douyinfe/semi-ui-19'
import { createBrowserRouter, createHashRouter, createRoutesFromElements, Navigate, Route, RouterProvider, useLocation } from 'react-router-dom'
import { useAuth } from '@/app/auth/authContext'
import { AdminLayout } from '@/app/layout/AdminLayout'
import { DemoDirectoryPage } from '@/mocks/runtime/DemoDirectoryPage'
import { isDemoDataEnabled } from '@/mocks/runtime/demoRuntime'
import { ForbiddenPage } from '@/pages/errors/ForbiddenPage'
import { LoginPage } from '@/pages/login/LoginPage'
import { NotFoundPage } from '@/pages/errors/NotFoundPage'
import { usesHashRouting } from '@/shared/browser/routeLocation'
import { appRoutes } from './routeRegistry'
import type { AppRoute, AppRouteId } from './routeRegistry'

/** 初始化反馈：演示数据服务就绪前显示可理解的状态；恢复失败时提供重试 */
function StartupScreen() {
  const { status, retryRestore } = useAuth()
  return (
    <div className="page auth-screen">
      <p role="status" className="auth-screen__state">
        {status === 'restore-failed' ? '会话恢复失败，可能是网络波动。' : '正在初始化演示数据服务…'}
      </p>
      {status === 'restore-failed' ? (
        <Button type="primary" theme="solid" onClick={retryRestore}>重试</Button>
      ) : null}
    </div>
  )
}

/**
 * 会话守卫（先于业务页面挂载）：
 * - 开发及演示构建：未登录进入后台跳到 /login，并保留完整站内目标（路径、查询参数和锚点）
 * - 普通构建与 Mock 启动失败：保留 v1 的无会话模式（数据页自行显示演示说明 / 启动失败提示）
 */
function AppShellGuard() {
  const { status } = useAuth()
  const location = useLocation()
  if (!isDemoDataEnabled || status === 'plain' || status === 'mock-failed') return <AdminLayout />
  if (status === 'starting' || status === 'restore-failed') return <StartupScreen />
  if (status === 'anonymous') {
    const redirect = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to={`/login?redirect=${encodeURIComponent(redirect)}`} replace />
  }
  return <AdminLayout />
}

/** 页面访问守卫：已登录但越权时给出明确的 403 页面反馈，业务页面不挂载 */
function RouteGuard({ route, children }: { route: AppRoute; children: ReactNode }) {
  const { can } = useAuth()
  if (!can(route.permission)) return <ForbiddenPage />
  const page = route.demoDirectory ? <DemoDirectoryPage entity={route.demoDirectory}>{children}</DemoDirectoryPage> : children
  return <Suspense fallback={<p className="page" role="status">正在加载页面…</p>}>{page}</Suspense>
}

function PageLoadError() {
  return (
    <div className="page">
      <header className="page__header"><h1 className="page__title">页面加载失败</h1></header>
      <Button type="primary" theme="solid" onClick={() => window.location.reload()}>刷新页面</Button>
    </div>
  )
}

const pageLoaders: Record<AppRouteId, () => Promise<{ default: ComponentType }>> = {
  'home': () => import('@/pages/home/HomePage').then((module) => ({ default: module.HomePage })),
  'users': () => import('@/features/users/UsersPage').then((module) => ({ default: module.UsersPage })),
  'products': () => import('@/features/products/ProductsPage').then((module) => ({ default: module.ProductsPage })),
  'categories': () => import('@/features/categories/CategoriesPage').then((module) => ({ default: module.CategoriesPage })),
  'design-system': () => import('@/pages/design-system/DesignSystemPage').then((module) => ({ default: module.DesignSystemPage })),
  'component-icons': () => import('@/pages/design-system/IconCatalogPage').then((module) => ({ default: module.IconCatalogPage })),
  'component-rich-text': () => import('@/pages/design-system/RichTextPage').then((module) => ({ default: module.RichTextPage })),
  'component-json': () => import('@/pages/design-system/JsonEditorPage').then((module) => ({ default: module.JsonEditorPage })),
  'roles': () => import('@/features/system/roles/RolesPage').then((module) => ({ default: module.RolesPage })),
  'departments': () => import('@/features/system/departments/DepartmentsPage').then((module) => ({ default: module.DepartmentsPage })),
  'menus': () => import('@/features/system/menus/MenusPage').then((module) => ({ default: module.MenusPage })),
  'dictionaries': () => import('@/features/system/dictionaries/DictionariesPage').then((module) => ({ default: module.DictionariesPage })),
  'logs': () => import('@/features/system/logs/LogsPage').then((module) => ({ default: module.OperationLogsPage })),
}

const createRouter = usesHashRouting ? createHashRouter : createBrowserRouter
const appRouter = createRouter(createRoutesFromElements(
  <>
    <Route path="/login" element={<LoginPage />} />
    <Route element={<AppShellGuard />}>
      {appRoutes.map((route) => {
        const Page = lazy(pageLoaders[route.id])
        return <Route key={route.path} path={route.path}
          element={<RouteGuard route={route}><Page /></RouteGuard>} errorElement={<PageLoadError />} />
      })}
      <Route path="*" element={<NotFoundPage />} />
    </Route>
  </>,
))

export function AppRouter() {
  return <RouterProvider router={appRouter} />
}
