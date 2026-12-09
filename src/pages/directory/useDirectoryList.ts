import { useEffect } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { parsePath, useLocation, useSearchParams } from 'react-router-dom'
import { applyListQueryUpdate, applyResolvedPage, readListQuery } from '../../app/demoList'
import type { ListQuery, ListResult } from '../../app/demoList'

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

export interface DirectoryListOptions<Extra extends Record<string, string>> {
  /**
   * 挂起页码写回：当业务条件（如分类 nodeId）尚未确认有效性时置 true，
   * 避免无效条件的空结果把页码提前收紧；由调用方在同一决策路径中完成 URL 修正。
   */
  holdPageCorrection?: boolean
  /**
   * 查询有效条件覆盖（含查询键）：如分类 nodeId 回退期间按「全部分类」查询。
   * 覆盖后的条件与 URL 修正后的条件一致，replace 成功后命中同一查询键，不重复发请求。
   */
  conditionOverride?: Partial<Extra>
}

// 路由器先写入地址栏，再提交渲染。筛选更新需要读取地址栏的最新路由。
function readCurrentRoute() {
  const { pathname, search, hash } = window.location
  if (import.meta.env.MODE !== 'pages') return { pathname, search }

  const route = parsePath(hash.slice(1))
  return { pathname: route.pathname ?? '/', search: route.search ?? '' }
}

export function useDirectoryList<Row, Extra extends Record<string, string> = {}>(
  key: string,
  fetchList: (query: ListQuery & Extra, signal: AbortSignal) => Promise<ListResult<Row>>,
  statuses: Record<string, string>,
  conditions?: DirectoryConditions<Extra>,
  options: DirectoryListOptions<Extra> = {},
) {
  const { holdPageCorrection = false, conditionOverride } = options
  const client = useQueryClient()
  const { pathname, search } = useLocation()
  const [params, setParams] = useSearchParams()
  const query = {
    ...normalizeDirectoryQuery(params, statuses, conditions),
    ...conditionOverride,
  } as ListQuery & Extra
  const list = useQuery({
    queryKey: [key, query],
    queryFn: ({ signal }) => fetchList(query, signal),
    placeholderData: keepPreviousData,
    retry: false,
  })
  // 占位数据与过期结果不写回页码
  const resolvedPage = list.isPlaceholderData ? undefined : list.data?.page

  useEffect(() => {
    if (holdPageCorrection || resolvedPage === undefined || resolvedPage === query.page) return
    const current = readCurrentRoute()
    if (current.pathname !== pathname || current.search !== search) return
    setParams((current) => applyResolvedPage(current, resolvedPage), { replace: true })
  }, [holdPageCorrection, pathname, query.page, resolvedPage, search, setParams])

  function update(patch: Partial<ListQuery> & Partial<Extra>) {
    const currentRoute = readCurrentRoute()
    if (currentRoute.pathname !== pathname) return
    const current = new URLSearchParams(currentRoute.search)
    const next = applyListQueryUpdate(current, patch as Record<string, string | number>, conditions?.defaults)
    if (next.toString() !== current.toString()) setParams(next)
  }

  return { query, list, update, refresh: () => client.invalidateQueries({ queryKey: [key] }) }
}
