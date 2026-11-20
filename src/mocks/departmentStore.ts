import { createDemoStore } from './demoStore'
import { departmentSeed } from './departmentSeed'

/** 部门共享 Store（部门管理、用户关联与选项查询共用同一份存储） */
export const departmentsStore = createDemoStore('departments', departmentSeed)
