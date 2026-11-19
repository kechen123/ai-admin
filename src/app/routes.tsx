import { House, Palette } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactElement } from 'react'
import { matchRoutes } from 'react-router-dom'
import { DesignSystemPage } from '../pages/design-system/DesignSystemPage'
import { HomePage } from '../pages/home/HomePage'

/**
 * 路由与菜单的唯一配置来源：
 * 侧栏菜单、顶栏页面标题、document.title 都从这里取值，保证高亮与标题一致。
 * 添加新页面时在此追加一项即可。
 */
export interface AppRoute {
  /** 完整路径，也是菜单选中状态的匹配依据 */
  path: string
  /** 页面 / 菜单标题 */
  title: string
  /** 菜单图标 */
  icon: LucideIcon
  /** 页面元素 */
  element: ReactElement
}

export const appRoutes: AppRoute[] = [
  { path: '/', title: '首页', icon: House, element: <HomePage /> },
  { path: '/design-system', title: '设计系统', icon: Palette, element: <DesignSystemPage /> },
]

/** 按完整路径匹配当前路由（首页按完整路径匹配；未知路径返回 undefined） */
export function findActiveRoute(pathname: string): AppRoute | undefined {
  return matchRoutes(appRoutes, pathname)?.[0]?.route
}
