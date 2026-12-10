import { useEffect, useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { readCurrentRoute } from '@/shared/browser/routeLocation'
import { applyListQueryUpdate, readStringParam } from '@/shared/query/listQuery'
import type { ListQuery, ListResult } from '@/shared/query/listQuery'
import { normalizeDirectoryQuery } from './directoryQuery'
import type { DirectoryConditions } from './directoryQuery'
import { useDirectoryList } from './useDirectoryList'

type TreeScope = { nodeId: string }

export function useTreeDirectoryList<Row>({ key, fetchList, statuses, conditions, nodes, treeReady, detailOpen = false }: {
  key: string
  fetchList: (query: ListQuery & TreeScope, signal: AbortSignal) => Promise<ListResult<Row>>
  statuses: Record<string, string>
  conditions: DirectoryConditions<TreeScope>
  nodes: readonly { id: string }[] | undefined
  treeReady: boolean
  detailOpen?: boolean
}) {
  const { pathname, search } = useLocation()
  const [params, setParams] = useSearchParams()
  const ids = useMemo(() => new Set(nodes?.map(({ id }) => id)), [nodes])
  const nodeId = readStringParam(params, 'nodeId', conditions.defaults.nodeId)
  const invalid = nodeId !== conditions.defaults.nodeId && !ids.has(nodeId)
  const fallback = treeReady && invalid
  const directory = useDirectoryList(key, fetchList, statuses, conditions, {
    holdPageCorrection: detailOpen || (nodeId !== conditions.defaults.nodeId && (!treeReady || invalid)),
    conditionOverride: fallback ? conditions.defaults : undefined,
  })
  const { list } = directory
  const fixupKey = fallback ? JSON.stringify(normalizeDirectoryQuery(params, statuses, conditions)) : ''

  // 以回退请求的结果一次校正节点与页码，失败时保留原查询供重试。
  useEffect(() => {
    if (detailOpen || !fixupKey || list.isPlaceholderData || !list.isSuccess || !list.data) return
    const current = readCurrentRoute()
    if (current.pathname !== pathname || current.search !== search) return
    const resultPage = list.data.page
    setParams((latest) => {
      if (JSON.stringify(normalizeDirectoryQuery(latest, statuses, conditions)) !== fixupKey) return latest
      return applyListQueryUpdate(latest, { ...conditions.defaults, page: resultPage }, conditions.defaults)
    }, { replace: true })
  }, [detailOpen, fixupKey, list.isPlaceholderData, list.isSuccess, list.data, pathname, search, statuses, conditions, setParams])

  return directory
}
