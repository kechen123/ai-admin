import { associationWriteLock, createDemoStore } from '@/mocks/store/demoStore'
import { departmentSeed } from './departmentSeed'

/** 部门共享 Store（部门管理、用户关联与选项查询共用同一份存储；写入走关联写入边界） */
export const departmentsStore = createDemoStore('departments', departmentSeed, associationWriteLock)
