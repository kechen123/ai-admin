import { readStringParam } from '@/shared/query/listQuery'
import type { DirectoryConditions } from '@/shared/directory/directoryQuery'

export const categoriesUrl = '/api/demo/categories'
export const categoryStatusLabels = { active: '启用', inactive: '停用' } as const
/** 根节点（无上级）在列表和编辑器中的统一占位文案 */
export const rootParentLabel = '无上级分类'

export interface CategoryFields {
  name: string
  code: string
  /** 上级分类 ID；根节点为 null */
  parentId: string | null
  sortOrder: number
  status: keyof typeof categoryStatusLabels
}

export interface ManagedCategory extends CategoryFields {
  id: string
  updatedAt: string
}

/** 列表行：上级分类名称由 Handler 依据最新存储计算，树请求失败时列表仍可独立显示 */
export interface CategoryRow extends ManagedCategory {
  parentName: string | null
}

/** 分类列表的额外 URL 条件：选中的树节点（该节点及全部后代） */
export const categoryConditions: DirectoryConditions<{ nodeId: string }> = {
  defaults: { nodeId: 'all' },
  parse: (params) => ({ nodeId: readStringParam(params, 'nodeId', 'all') }),
}

export type TreeScenario = 'normal' | 'error'

/**
 * 树端点返回全量分类数据（构树、上级选择与父级名称推导用），与列表搜索、分页、
 * 列表 scenario 无关；树的演示失败条件独立为 treeScenario=error。
 */
