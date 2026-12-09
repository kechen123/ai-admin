import type { ReactNode } from 'react'
import { LocaleProvider } from '@douyinfe/semi-ui-19'
import zhCN from '@douyinfe/semi-ui-19/lib/es/locale/source/zh_CN'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Button } from '@douyinfe/semi-ui-19'
import { AdminLayout } from '../layouts/AdminLayout'
import { ForbiddenPage } from '../pages/ForbiddenPage'
import { LoginPage } from '../pages/login/LoginPage'
import { NotFoundPage } from '../pages/NotFoundPage'
import { AuthProvider } from './AuthProvider'
import { useAuth } from './authContext'
import { isDemoDataEnabled } from '../mocks'
import { appRoutes } from './routes'
import type { AppRoute } from './routes'

const queryClient = new QueryClient()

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
  return children
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<AppShellGuard />}>
        {appRoutes.map((route) => (
          <Route key={route.path} path={route.path}
            element={<RouteGuard route={route}>{route.element}</RouteGuard>} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}

const AppRouter = import.meta.env.MODE === 'pages' ? HashRouter : BrowserRouter

export function App() {
  return (
    <AppRouter>
      <LocaleProvider locale={zhCN}>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <AppRoutes />
          </AuthProvider>
        </QueryClientProvider>
      </LocaleProvider>
    </AppRouter>
  )
}
