import { BookOpen, Building2, FolderTree, House, ListChecks, Package, Palette, ScrollText, Shield, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { ReactElement } from 'react'
import { matchRoutes } from 'react-router-dom'
import type { Permission } from './permissions'
import { CategoriesPage } from '../pages/categories/CategoriesPage'
import { DesignSystemPage } from '../pages/design-system/DesignSystemPage'
import { HomePage } from '../pages/home/HomePage'
import { ProductsPage } from '../pages/products/ProductsPage'
import { DepartmentsPage } from '../pages/system/departments/DepartmentsPage'
import { DictionariesPage } from '../pages/system/dictionaries/DictionariesPage'
import { OperationLogsPage } from '../pages/system/logs/LogsPage'
import { MenusPage } from '../pages/system/menus/MenusPage'
import { RolesPage } from '../pages/system/roles/RolesPage'
import { UsersPage } from '../pages/users/UsersPage'

/**
 * 路由与菜单的唯一静态页面注册表：
 * 侧栏菜单、顶栏页面标题、document.title 都从这里取值，保证高亮与标题一致。
 * 添加新页面时在此追加一项即可。
 * 菜单管理与侧栏读取同一份持久化菜单树；隐藏菜单只影响导航，
 * 已有路由继续按这里的页面访问权限判断（菜单元数据不得扩张页面访问权）。
 */
export interface AppRoute {
  /** 稳定路由 ID（菜单页面节点的路由标识，注册后不随标题变化） */
  id: string
  /** 完整路径，也是菜单选中状态的匹配依据 */
  path: string
  /** 页面 / 菜单默认标题（菜单配置了名称时优先用菜单名） */
  title: string
  /** 菜单默认图标 */
  icon: LucideIcon
  /** 页面访问权限；缺省表示登录后即可访问 */
  permission?: Permission
  /** 页面元素 */
  element: ReactElement
}

export const appRoutes: AppRoute[] = [
  { id: 'home', path: '/', title: '首页', icon: House, element: <HomePage /> },
  { id: 'users', path: '/users', title: '用户管理', icon: Users, permission: 'users:view', element: <UsersPage /> },
  { id: 'products', path: '/products', title: '商品管理', icon: Package, permission: 'products:view', element: <ProductsPage /> },
  { id: 'categories', path: '/categories', title: '分类管理', icon: FolderTree, permission: 'categories:view', element: <CategoriesPage /> },
  { id: 'design-system', path: '/design-system', title: '设计系统', icon: Palette, permission: 'design-system:view', element: <DesignSystemPage /> },
  { id: 'roles', path: '/system/roles', title: '角色管理', icon: Shield, permission: 'roles:view', element: <RolesPage /> },
  { id: 'departments', path: '/system/departments', title: '部门管理', icon: Building2, permission: 'departments:view', element: <DepartmentsPage /> },
  { id: 'menus', path: '/system/menus', title: '菜单管理', icon: ListChecks, permission: 'menus:view', element: <MenusPage /> },
  { id: 'dictionaries', path: '/system/dictionaries', title: '数据字典', icon: BookOpen, permission: 'dictionaries:view', element: <DictionariesPage /> },
  { id: 'logs', path: '/system/operation-logs', title: '操作日志', icon: ScrollText, permission: 'logs:view', element: <OperationLogsPage /> },
]

/** 按完整路径匹配当前路由（首页按完整路径匹配；未知路径返回 undefined） */
export function findActiveRoute(pathname: string): AppRoute | undefined {
  return matchRoutes(appRoutes, pathname)?.[0]?.route
}
