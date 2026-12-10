import { readStringParam } from '@/shared/query/listQuery'
import type { DirectoryConditions } from '@/shared/directory/directoryQuery'

/**
 * 部门管理的数据模型（独立数据模型，树 + 列表参考分类管理）。
 * 部门使用稳定 ID、唯一编码，支持上级、负责人、联系方式、排序与状态。
 */

export const departmentsUrl = '/api/demo/departments'
export const departmentStatusLabels = { active: '启用', inactive: '停用' } as const
/** 根节点（无上级）在列表和编辑器中的统一占位文案 */
export const rootParentLabel = '无上级部门'

export interface DepartmentFields {
  name: string
  /** 部门唯一编码 */
  code: string
  /** 上级部门 ID；根部门为 null */
  parentId: string | null
  /** 负责人 */
  leader: string
  /** 联系方式 */
  contact: string
  sortOrder: number
  status: keyof typeof departmentStatusLabels
}

export interface ManagedDepartment extends DepartmentFields {
  id: string
  updatedAt: string
}

/** 列表行：上级部门名称由 Handler 依据最新存储计算 */
export interface DepartmentRow extends ManagedDepartment {
  parentName: string | null
}

/** 部门列表的额外 URL 条件：选中的树节点（该节点及全部后代） */
export const departmentConditions: DirectoryConditions<{ nodeId: string }> = {
  defaults: { nodeId: 'all' },
  parse: (params) => ({ nodeId: readStringParam(params, 'nodeId', 'all') }),
}

/** 用户表单所需的最小部门选项数据（独立于管理页完整列表授权） */
export interface DepartmentOption {
  id: string
  name: string
  status: keyof typeof departmentStatusLabels
}
