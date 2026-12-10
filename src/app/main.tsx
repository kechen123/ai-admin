import '@douyinfe/semi-ui-19/react19-adapter'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { initializeTheme } from './theme/themePreference'
import '../styles/index.css'

initializeTheme()

const rootElement = document.getElementById('root')
if (!rootElement) {
  throw new Error('找不到 #root 挂载节点')
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
