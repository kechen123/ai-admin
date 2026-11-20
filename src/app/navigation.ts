import { useCallback, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { matchRoutes } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { isDemoDataEnabled } from '../mocks'
import { fetchMenus, menuIcons } from '../pages/system/menus/menusApi'
import type { ManagedMenu } from '../pages/system/menus/menusApi'
import { useAuth } from './authContext'
import { buildTree } from './hierarchy'
import type { HierarchyNode } from './hierarchy'
import { House } from 'lucide-react'
import { appRoutes } from './routes'
import type { AppRoute } from './routes'
import type { Permission } from './permissions'

/**
 * 导航解析：侧栏、顶栏和文档标题共用解析后的菜单数据。
 * 菜单管理与侧栏读取同一份持久化菜单树；隐藏父节点时收起整棵子树，
 * 无可见子项的组不占导航；菜单元数据不得扩张页面访问权
 * （页面仍按注册表的页面访问权限判断，菜单可见权限只进一步收窄）。
 */

export interface NavDisplayNode {
  id: string
  type: 'group' | 'page'
  name: string
  icon: LucideIcon
  /** 页面链接的路径（分组无路径） */
  path?: string
  children: NavDisplayNode[]
}

type MenuNodeTree = HierarchyNode<ManagedMenu>

function nodeVisible(node: MenuNodeTree, routeById: ReadonlyMap<string, AppRoute>, can: (permission?: Permission) => boolean) {
  if (!node.visible) return false
  if (node.permission && !can(node.permission)) return false
  if (node.type === 'page') {
    const route = node.routeId ? routeById.get(node.routeId) : undefined
    return Boolean(route) && can(route?.permission)
  }
  return true
}

export function resolveNavTree(
  menus: readonly ManagedMenu[],
  registry: readonly AppRoute[],
  can: (permission?: Permission) => boolean,
): NavDisplayNode[] {
  const routeById = new Map(registry.map((route) => [route.id, route]))
  const convert = (nodes: readonly MenuNodeTree[]): NavDisplayNode[] => {
    const out: NavDisplayNode[] = []
    for (const node of nodes) {
      if (!nodeVisible(node, routeById, can)) continue
      const children = convert(node.children)
      // 无可见子项的组不占导航
      if (node.type === 'group' && children.length === 0) continue
      const route = node.routeId ? routeById.get(node.routeId) : undefined
      out.push({
        id: node.id,
        type: node.type,
        name: node.name,
        icon: (node.icon && menuIcons[node.icon]) || route?.icon || House,
        path: route?.path,
        children,
      })
    }
    return out
  }
  return convert(buildTree(menus))
}

/** 标题解析：菜单配置了名称时优先用菜单名，没有对应菜单项时使用注册标题 */
export function resolveNavTitle(
  menus: readonly ManagedMenu[],
  registry: readonly AppRoute[],
  pathname: string,
): string {
  const matched = matchRoutes([...registry], pathname)?.[0]?.route
  if (!matched) return '页面不存在'
  const menu = menus.find((node) => node.type === 'page' && node.routeId === matched.id)
  return menu?.name ?? matched.title
}

/** 普通构建 / Mock 启动失败 / 菜单数据不可用时的静态注册表回退（v1 平铺） */
export function registryNavFallback(registry: readonly AppRoute[]): NavDisplayNode[] {
  return registry.map((route) => ({
    id: route.id,
    type: 'page' as const,
    name: route.title,
    icon: route.icon,
    path: route.path,
    children: [],
  }))
}

export function registryNavTitle(registry: readonly AppRoute[], pathname: string): string {
  const matched = matchRoutes([...registry], pathname)?.[0]?.route
  return matched?.title ?? '页面不存在'
}

/**
 * 导航数据 Hook：演示构建从 Mock 菜单模型读取（与菜单管理同一份持久化树），
 * 普通构建与数据不可用时回退静态注册表。
 */
export function useNavModel() {
  const { status, can } = useAuth()
  const plain = !isDemoDataEnabled || status === 'plain' || status === 'mock-failed'
  const menus = useQuery({
    queryKey: ['demo-menus', 'all'],
    queryFn: ({ signal }) => fetchMenus(signal),
    enabled: !plain && status === 'authenticated',
    retry: false,
  })
  const rows = menus.data?.menus
  const usable = !plain && Boolean(rows) && !menus.isError

  const tree = useMemo(() => {
    if (usable) return resolveNavTree(rows ?? [], appRoutes, can)
    // 菜单数据加载中不闪现未过滤入口；普通构建 / 启动失败 / 数据不可用时回退注册表
    return plain || menus.isError ? registryNavFallback(appRoutes) : []
  }, [usable, plain, rows, menus.isError, can])
  const titleFor = useCallback(
    (pathname: string) => (usable
      ? resolveNavTitle(rows ?? [], appRoutes, pathname)
      : registryNavTitle(appRoutes, pathname)),
    [usable, rows],
  )
  return { tree, titleFor }
}
