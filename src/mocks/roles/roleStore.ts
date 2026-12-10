import { associationWriteLock, createDemoStore } from '@/mocks/store/demoStore'
import { roleSeed } from './roleSeed'

/** 角色共享 Store（会话权限、角色管理与用户关联共用同一份存储；写入走关联写入边界） */
export const rolesStore = createDemoStore('roles', roleSeed, associationWriteLock)
