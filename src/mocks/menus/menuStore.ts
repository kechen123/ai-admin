import { createDemoStore } from '@/mocks/store/demoStore'
import { menuSeed } from './menuSeed'

/** 菜单共享 Store（菜单管理与侧栏读取同一份持久化树） */
export const menusStore = createDemoStore('menus', menuSeed)
