import type { LucideIcon } from 'lucide-react'
import {
  Bell, BookOpen, Building2, ClipboardList, Database, FileText, Folder, FolderTree, House, KeyRound,
  LayoutList, ListChecks, Network, Package, Palette, ScrollText, Settings, Shield, SlidersHorizontal,
  Star, Tag, Users, Wrench,
} from 'lucide-react'
import { apiRequest, sendJson } from '../../../app/apiClient'
import { listSearchParams } from '../../../app/demoList'
import type { ListQuery, ListResult } from '../../../app/demoList'
import type { HierarchyNode } from '../../../app/hierarchy'
import type { Permission } from '../../../app/permissions'
import { permissionCatalog } from '../../../app/permissions'

/**
 * 菜单管理的数据模型：菜单管理与侧栏读取同一份持久化树。
 * 节点区分分组和页面链接；页面节点只可选已注册路由；图标取自白名单。
 */

export const menusUrl = '/api/demo/menus'

export type MenuNodeType = 'group' | 'page'

export const menuNodeTypeLabels = { group: '分组', page: '页面链接' } as const

/** 图标白名单（页面节点缺省用注册表图标，菜单可覆盖） */
export const menuIcons: Record<string, LucideIcon> = {
  house: House,
  users: Users,
  package: Package,
  'folder-tree': FolderTree,
  folder: Folder,
  palette: Palette,
  shield: Shield,
  'building-2': Building2,
  'book-open': BookOpen,
  'scroll-text': ScrollText,
  settings: Settings,
  'list-checks': ListChecks,
  'layout-list': LayoutList,
  'file-text': FileText,
  'clipboard-list': ClipboardList,
  bell: Bell,
  star: Star,
  tag: Tag,
  'key-round': KeyRound,
  network: Network,
  wrench: Wrench,
  database: Database,
  'sliders-horizontal': SlidersHorizontal,
}

export const menuIconOptions = Object.keys(menuIcons).map((value) => ({ value, label: value }))

export function isMenuIcon(value: string): value is keyof typeof menuIcons {
  return Object.hasOwn(menuIcons, value)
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

export function fetchMenus(signal: AbortSignal) {
  return apiRequest<{ menus: ManagedMenu[] }>(menusUrl, { signal })
}

export function fetchMenuTree(query: ListQuery, signal: AbortSignal) {
  return apiRequest<ListResult<MenuTreeRow>>(`${menusUrl}/tree?${listSearchParams(query)}`, { signal })
}

export function saveMenu(fields: MenuFields, id?: string) {
  return sendJson<MenuRow>(id ? `${menusUrl}/${id}` : menusUrl, id ? 'PATCH' : 'POST', fields)
}

export function deleteMenu(id: string) {
  return apiRequest<{ id: string }>(`${menusUrl}/${id}`, { method: 'DELETE' })
}

/** 表单排序值校验：只接受安全范围内的整数 */
export function validSortOrder(value: string) {
  return /^-?\d+$/.test(value.trim()) && Number.isSafeInteger(Number(value.trim()))
}
