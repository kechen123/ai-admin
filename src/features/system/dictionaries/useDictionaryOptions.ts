import { useCallback } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchDictionaryOptions } from './dictionariesApi'
import type { DictionaryOption } from './dictionaryModel'

const emptyOptions: readonly DictionaryOption[] = []

/**
 * 按类型编码查询字典选项的统一 Hook（供 Select 选项及文案复用）。
 * 返回启用类型下启用且稳定排序的条目；消费查询权限与字典管理权限分开判断。
 */
export function useDictionaryOptions(code: string) {
  const options = useQuery({
    queryKey: ['demo-dictionaries', 'options', code],
    queryFn: ({ signal }) => fetchDictionaryOptions(code, signal),
    enabled: Boolean(code),
    retry: false,
  })
  const rows: readonly DictionaryOption[] = options.data?.options ?? emptyOptions

  /** 值 → 显示名（文案复用；未知值原样返回） */
  const labelOf = useCallback((value: string) => {
    return rows.find((option) => option.value === value)?.name ?? value
  }, [rows])

  return { rows, labelOf, loading: options.isLoading, error: options.isError, refetch: options.refetch }
}
