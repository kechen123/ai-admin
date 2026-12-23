import { BookOpen, Building2, FileJson, FolderTree, House, ListChecks, Package, Palette, ScrollText, Shapes, Shield, TextCursorInput, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { matchRoutes } from 'react-router-dom'
import type { Permission } from '@/app/auth/permissions'

/**
 * 页面注册表定义路径、默认标题和访问权限。
 * 演示页面要出现在默认侧栏，还需在 menuSeed 登记对应 routeId。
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
  /** 依赖演示数据的列表实体名称 */
  demoDirectory?: string
}

export const appRoutes = [
  { id: 'home', path: '/', title: '首页', icon: House },
  { id: 'users', path: '/users', title: '用户管理', icon: Users, permission: 'users:view', demoDirectory: '用户' },
  { id: 'products', path: '/products', title: '商品管理', icon: Package, permission: 'products:view', demoDirectory: '商品' },
  { id: 'categories', path: '/categories', title: '分类管理', icon: FolderTree, permission: 'categories:view', demoDirectory: '分类' },
  { id: 'design-system', path: '/design-system', title: '设计系统', icon: Palette, permission: 'design-system:view' },
  { id: 'component-icons', path: '/design-system/icons', title: '图标集合', icon: Shapes, permission: 'design-system:view' },
  { id: 'component-rich-text', path: '/design-system/rich-text', title: '富文本编辑器', icon: TextCursorInput, permission: 'design-system:view' },
  { id: 'component-json', path: '/design-system/json', title: 'JSON 编辑器', icon: FileJson, permission: 'design-system:view' },
  { id: 'roles', path: '/system/roles', title: '角色管理', icon: Shield, permission: 'roles:view', demoDirectory: '角色' },
  { id: 'departments', path: '/system/departments', title: '部门管理', icon: Building2, permission: 'departments:view', demoDirectory: '部门' },
  { id: 'menus', path: '/system/menus', title: '菜单管理', icon: ListChecks, permission: 'menus:view', demoDirectory: '菜单' },
  { id: 'dictionaries', path: '/system/dictionaries', title: '数据字典', icon: BookOpen, permission: 'dictionaries:view', demoDirectory: '字典' },
  { id: 'logs', path: '/system/operation-logs', title: '操作日志', icon: ScrollText, permission: 'logs:view', demoDirectory: '日志' },
] as const satisfies readonly AppRoute[]

export type AppRouteId = (typeof appRoutes)[number]['id']

/** 按完整路径匹配当前路由（首页按完整路径匹配；未知路径返回 undefined） */
export function findActiveRoute(pathname: string): AppRoute | undefined {
  return matchRoutes([...appRoutes], pathname)?.[0]?.route
}
