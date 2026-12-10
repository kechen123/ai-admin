import { LocaleProvider } from '@douyinfe/semi-ui-19'
import zhCN from '@douyinfe/semi-ui-19/lib/es/locale/source/zh_CN'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AuthProvider } from './auth/AuthProvider'
import { AppRouter } from './routing/AppRouter'
import { useApplyTheme } from './theme/themePreference'

const queryClient = new QueryClient()

export function App() {
  useApplyTheme()
  return (
    <LocaleProvider locale={zhCN}>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppRouter />
        </AuthProvider>
      </QueryClientProvider>
    </LocaleProvider>
  )
}
