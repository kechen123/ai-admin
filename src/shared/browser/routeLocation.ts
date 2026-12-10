import { parsePath } from 'react-router-dom'

export const usesHashRouting = import.meta.env.MODE === 'pages'

// 路由器先写入地址栏，再提交渲染。筛选更新需要读取地址栏的最新路由。
export function readCurrentRoute() {
  const { pathname, search, hash } = window.location
  if (!usesHashRouting) return { pathname, search }

  const route = parsePath(hash.slice(1))
  return { pathname: route.pathname ?? '/', search: route.search ?? '' }
}
