export const pageSizes = [10, 20]

export interface ListResult<T> {
  rows: T[]
  total: number
  page: number
}

export function readListQuery(params: URLSearchParams) {
  const page = Number(params.get('page'))
  const pageSize = Number(params.get('pageSize'))
  const scenario = params.get('scenario')
  return {
    keyword: params.get('keyword')?.trim() ?? '',
    status: params.get('status') ?? 'all',
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    pageSize: pageSizes.includes(pageSize) ? pageSize : pageSizes[0],
    sort: params.get('sort') ?? 'updatedAt',
    order: params.get('order') === 'asc' ? 'asc' : 'desc',
    scenario: scenario === 'empty' || scenario === 'error' ? scenario : 'normal',
  }
}

export type ListQuery = ReturnType<typeof readListQuery>

/** 各基础查询条件的默认值：URL 序列化时与默认值相同的条件会被省略 */
export const listQueryDefaults = {
  keyword: '',
  status: 'all',
  page: 1,
  pageSize: pageSizes[0],
} as const

export function listSearchParams(query: Record<string, string | number>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    params.set(key, String(value))
  }
  return params
}

/**
 * 纯逻辑：把查询条件增量写回 URL。
 * - 与默认值相同的条件从 URL 省略（含空字符串、'all'、page=1、pageSize=默认值）
 * - 未涉及的参数（含其他模块的条件）原样保留
 */
export function applyListQueryUpdate(
  params: URLSearchParams,
  patch: Record<string, string | number>,
  extraDefaults: Record<string, string> = {},
) {
  const defaults: Record<string, string | number> = { ...listQueryDefaults, ...extraDefaults }
  const next = new URLSearchParams(params)
  for (const [name, value] of Object.entries(patch)) {
    if (value === '' || value === defaults[name]) next.delete(name)
    else next.set(name, String(value))
  }
  return next
}

/**
 * 纯逻辑：服务端页码修正写回 URL（replace 语义）。
 * 仅改写 page，保留其余参数（如业务条件）；修正后的第 1 页从 URL 省略。
 */
export function applyResolvedPage(params: URLSearchParams, resolvedPage: number) {
  const next = new URLSearchParams(params)
  if (resolvedPage === 1) next.delete('page')
  else next.set('page', String(resolvedPage))
  return next
}

/** 纯逻辑：读取业务条件值，缺失或不在允许集合内时回退默认值 */
export function readChoiceParam<V extends string>(
  params: URLSearchParams,
  name: string,
  values: readonly V[],
  fallback: V,
): V {
  const value = params.get(name)
  return values.includes(value as V) ? (value as V) : fallback
}

/** 纯逻辑：读取自由字符串业务条件（如树节点 nodeId），缺失或空白时回退默认值 */
export function readStringParam(params: URLSearchParams, name: string, fallback: string) {
  const value = params.get(name)?.trim()
  return value ? value : fallback
}
