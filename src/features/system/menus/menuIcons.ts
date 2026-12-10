import type { LucideIcon } from 'lucide-react'
import {
  Bell, BookOpen, Building2, ClipboardList, Database, FileText, Folder, FolderTree, House, KeyRound,
  LayoutList, ListChecks, Network, Package, Palette, ScrollText, Settings, Shield, SlidersHorizontal,
  Star, Tag, Users, Wrench,
} from 'lucide-react'
import type { MenuIconName } from './menuModel'

/** 图标白名单（页面节点缺省用注册表图标，菜单可覆盖） */
export const menuIcons: Record<MenuIconName, LucideIcon> = {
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
