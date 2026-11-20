import { createDemoStore } from './demoStore'
import { roleSeed } from './roleSeed'

/** 角色共享 Store（会话权限、角色管理与用户关联共用同一份存储） */
export const rolesStore = createDemoStore('roles', roleSeed)
