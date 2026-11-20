import { delay, HttpResponse } from 'msw'
import { readListQuery } from '../app/demoList'
import type { ListQuery } from '../app/demoList'

interface DemoRow {
  id: string
  name: string
  updatedAt: string
}

export function createDemoStore<T extends DemoRow>(name: string, seed: T[]) {
  const storageKey = `ai-admin:demo-${name}-v1`

  function read(): T[] {
    try {
      const saved = globalThis.localStorage.getItem(storageKey)
      const rows: unknown = saved === null ? null : JSON.parse(saved)
      return Array.isArray(rows) ? rows as T[] : seed
    } catch {
      return seed
    }
  }

  function write(rows: T[]) {
    globalThis.localStorage.setItem(storageKey, JSON.stringify(rows))
  }

  function reset() {
    globalThis.localStorage.removeItem(storageKey)
    return HttpResponse.json({ total: seed.length })
  }

  function remove(id: string, missingMessage: string) {
    const rows = read()
    if (!rows.some((row) => row.id === id)) {
      return mockError(missingMessage, 404)
    }
    write(rows.filter((row) => row.id !== id))
    return HttpResponse.json({ id })
  }

  function mutate(operation: () => Response | Promise<Response>) {
    return withDemoDelay(() => globalThis.navigator?.locks
      ? navigator.locks.request(storageKey, operation)
      : operation())
  }

  return { read, write, reset, remove, mutate }
}

export function mockError(message: string, status = 400, field?: string, reason?: string) {
  return HttpResponse.json({ message, field, reason }, { status })
}

export async function withDemoDelay(resolve: () => Response | Promise<Response>) {
  await delay(280)
  try {
    return await resolve()
  } catch {
    return mockError('演示数据操作失败，请检查浏览器存储后重试。', 500)
  }
}

export function demoList<T extends DemoRow>(
  request: Request,
  rows: T[],
  matches: (row: T, query: ListQuery, params: URLSearchParams) => boolean,
  sortValues: Record<string, (row: T) => string | number>,
) {
  const params = new URL(request.url).searchParams
  const query = readListQuery(params)
  if (query.scenario === 'error') return mockError('演示列表请求失败。', 503)

  const sortValue = Object.hasOwn(sortValues, query.sort) ? sortValues[query.sort] : (row: T) => row.updatedAt
  const matching = query.scenario === 'empty' ? [] : rows.filter((row) => matches(row, query, params))
  matching.sort((left, right) => {
    const a = sortValue(left)
    const b = sortValue(right)
    const order = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b), 'zh-CN')
    return order * (query.order === 'asc' ? 1 : -1) || left.id.localeCompare(right.id)
  })
  const total = matching.length
  const page = Math.min(query.page, Math.max(1, Math.ceil(total / query.pageSize)))
  const start = (page - 1) * query.pageSize
  return HttpResponse.json({ rows: matching.slice(start, start + query.pageSize), total, page })
}
