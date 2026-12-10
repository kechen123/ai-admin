import { readListQuery } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'

export type DirectoryFilters<V extends string = never> = Pick<ListQuery, 'keyword' | 'status'> & Record<V, string>

/** 筛选栏里由业务模块传入的可选下拉条件（如商品分类）：字段名、标签、选项和默认值都由调用方提供 */
export interface DirectorySelectFilter<V extends string = string> {
  /** URL 参数名 */
  param: V
  /** 可访问标签（如「商品分类」） */
  label: string
  /** 「全部」项文案（如「全部分类」） */
  allLabel: string
  /** 默认值：等于默认值时从 URL 省略 */
  defaultValue: string
  /** 其余选项 */
  options: readonly { value: string; label: string }[]
}

/**
 * 业务模块声明的额外 URL 查询条件（商品 category、分类 nodeId 等）。
 * defaults：条件默认值（等于默认值时从 URL 省略）；
 * parse：从 URL 解析并校验，非法值回退默认值。
 */
export interface DirectoryConditions<T extends Record<string, string>> {
  defaults: T
  parse: (params: URLSearchParams) => T
}

/**
 * 归一化查询条件：查询请求与自动 URL 修正的守卫共用这一套解析
 * （非法 status 按「全部状态」处理、额外条件非法值回退默认值）。
 */
export function normalizeDirectoryQuery<Extra extends Record<string, string> = {}>(
  params: URLSearchParams,
  statuses: Record<string, string>,
  conditions?: DirectoryConditions<Extra>,
): ListQuery & Extra {
  const values = readListQuery(params)
  return {
    ...values,
    status: Object.hasOwn(statuses, values.status) ? values.status : 'all',
    ...(conditions?.parse(params) ?? {}),
  } as ListQuery & Extra
}
