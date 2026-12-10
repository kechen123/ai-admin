import type { HierarchyNode } from '@/shared/lib/hierarchy'
import type { Permission } from '@/app/auth/permissions'
import { permissionCatalog } from '@/app/auth/permissions'

/**
 * 菜单管理的数据模型：菜单管理与侧栏读取同一份持久化树。
 * 节点区分分组和页面链接；页面节点只可选已注册路由；图标取自白名单。
 */

export const menusUrl = '/api/demo/menus'

export type MenuNodeType = 'group' | 'page'

export const menuNodeTypeLabels = { group: '分组', page: '页面链接' } as const

const iconNames = [
  'house', 'users', 'package', 'folder-tree', 'folder', 'palette', 'shield', 'building-2',
  'book-open', 'scroll-text', 'settings', 'list-checks', 'layout-list', 'file-text', 'clipboard-list', 'bell',
  'star', 'tag', 'key-round', 'network', 'wrench', 'database', 'sliders-horizontal',
] as const

export type MenuIconName = (typeof iconNames)[number]
export const menuIconOptions = iconNames.map((value) => ({ value, label: value }))

const availableIcons: ReadonlySet<string> = new Set(iconNames)

export function isMenuIcon(value: string): value is MenuIconName {
  return availableIcons.has(value)
}

export interface MenuFields {
  /** 名称（同级下唯一，作为菜单标识） */
  name: string
  type: MenuNodeType
  /** 页面链接的路由 ID（稳定路由 ID）；分组为 null */
  routeId: string | null
  /** 图标（白名单内名称） */
  icon: string
  /** 上级菜单 ID；根节点为 null */
  parentId: string | null
  sortOrder: number
  /** 显示状态；隐藏父节点时收起整棵子树 */
  visible: boolean
  /** 菜单可见权限（可选；只影响导航显示，不得扩张页面访问权） */
  permission: Permission | null
}

export interface ManagedMenu extends MenuFields {
  id: string
  updatedAt: string
}

/** 列表行：上级名称由 Handler 依据最新存储计算 */
export interface MenuRow extends ManagedMenu {
  parentName: string | null
}

export type MenuTreeRow = HierarchyNode<ManagedMenu>

/** 菜单可见权限选项（按模块分组展开为扁平选项） */
export const menuPermissionOptions = [
  { value: '', label: '不限（登录即可见）' },
  ...permissionCatalog.flatMap((module) =>
    module.items.map((item) => ({ value: item.value, label: `${module.label} · ${item.label}` }))),
]
