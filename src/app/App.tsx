import { LocaleProvider } from '@douyinfe/semi-ui-19'
import zhCN from '@douyinfe/semi-ui-19/lib/es/locale/source/zh_CN'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { AdminLayout } from '../layouts/AdminLayout'
import { NotFoundPage } from '../pages/NotFoundPage'
import { appRoutes } from './routes'

const queryClient = new QueryClient()

export function App() {
  return (
    <BrowserRouter>
      <LocaleProvider locale={zhCN}>
        <QueryClientProvider client={queryClient}>
          <Routes>
            <Route element={<AdminLayout />}>
              {appRoutes.map((route) => (
                <Route key={route.path} path={route.path} element={route.element} />
              ))}
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </QueryClientProvider>
      </LocaleProvider>
    </BrowserRouter>
  )
}
