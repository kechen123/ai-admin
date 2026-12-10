import { delay, HttpResponse } from 'msw'
import { readListQuery } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'

interface DemoRow {
  id: string
  name: string
  updatedAt: string
}

/**
 * 共同写入边界（锁名）：
 * - 关联写入边界：用户关联写入 / 恢复与角色、部门的关联校验和删除共用，
 *   保证并发分配与删除不会留下悬空外键
 * - 字典写入边界：字典类型与字典项共用，保证建项与删类型不会留下悬空外键
 * 同一边界内的操作在同一把锁内串行，校验基于锁内最新数据；
 * 边界内不得再嵌套获取同一把锁。
 */
export const associationWriteLock = 'ai-admin:demo-associations-v1'
export const dictionaryWriteLock = 'ai-admin:demo-dictionaries-v1'

/** 无 Web Locks 时按锁名串行执行的回退队列（同一写入边界保持互斥语义） */
const lockQueues = new Map<string, Promise<unknown>>()

function withNamedLock<T>(name: string, operation: () => T | Promise<T>): Promise<T> {
  if (globalThis.navigator?.locks) {
    return navigator.locks.request(name, operation) as Promise<T>
  }
  const previous = lockQueues.get(name) ?? Promise.resolve()
  const run = previous.then(operation, operation)
  lockQueues.set(name, run.then(() => undefined, () => undefined))
  return run
}

export function createDemoStore<T extends DemoRow>(name: string, seed: T[], lockName = `ai-admin:demo-${name}-v1`) {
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
    return withDemoDelay(() => withNamedLock(lockName, operation))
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
