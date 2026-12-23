import { useEffect } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useSearchParams } from 'react-router-dom'
import { applyListQueryUpdate, applyResolvedPage } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { readCurrentRoute } from '@/shared/browser/routeLocation'
import { normalizeDirectoryQuery } from './directoryQuery'
import type { DirectoryConditions } from './directoryQuery'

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
  // 刷新期间可以继续展示缓存，但要等当前查询成功后才能改写页码。
  const resolvedPage = list.isSuccess && !list.isPlaceholderData && list.fetchStatus === 'idle'
    ? list.data.page
    : undefined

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

  function readCurrentQuery() {
    const current = readCurrentRoute()
    if (current.pathname !== pathname || current.search === search) return query
    return normalizeDirectoryQuery(new URLSearchParams(current.search), statuses, conditions)
  }

  return { query, list, resolvedPage, update, readCurrentQuery, refresh: () => client.invalidateQueries({ queryKey: [key] }) }
}
