import type { Permission } from '../app/permissions'
import { requirePermission } from './authGuard'
import type { DemoIdentity } from './sessionStore'

/**
 * 统一 Mock 写操作日志接入点：所有业务写端点经 guardedWrite 产生记录。
 * 只保存明确允许的摘要字段（操作人、模块、类型、对象、时间、结果、描述），
 * 不保存原始请求、密码、会话标识、邮箱、联系方式或备注。
 * 日志读取不产生日志；被拒绝的请求不产生成功记录或业务写入。
 */

export type OperationAction =
  | 'create' | 'update' | 'delete' | 'enable' | 'disable' | 'batch' | 'reset' | 'grant' | 'config'

export const operationActionLabels: Record<OperationAction, string> = {
  create: '新增',
  update: '编辑',
  delete: '删除',
  enable: '启用',
  disable: '停用',
  batch: '批量操作',
  reset: '恢复演示数据',
  grant: '授权',
  config: '配置',
}

export interface OperationLog {
  id: string
  at: string
  operator: string
  module: string
  action: OperationAction
  target: string
  result: 'success' | 'failure'
  detail: string
}

const storageKey = 'ai-admin:demo-operation-logs-v1'
const maxEntries = 500

/**
 * 演示种子记录（只含允许的摘要字段，供管理页与截图展示；不来自真实请求）。
 * 首次写入落盘前读取回退到种子。
 */
export const operationLogSeed: OperationLog[] = [
  {
    id: 'log-seed-1',
    at: '2026-11-17T09:12:00.000Z',
    operator: '陈若宁',
    module: '用户',
    action: 'update',
    target: '许南初',
    result: 'success',
    detail: '',
  },
  {
    id: 'log-seed-2',
    at: '2026-11-17T14:30:00.000Z',
    operator: '陈若宁',
    module: '商品',
    action: 'batch',
    target: '3 件商品',
    result: 'success',
    detail: '',
  },
  {
    id: 'log-seed-3',
    at: '2026-11-18T10:05:00.000Z',
    operator: '陈若宁',
    module: '用户',
    action: 'create',
    target: '验收示例',
    result: 'failure',
    detail: '该邮箱已被其他用户使用。',
  },
  {
    id: 'log-seed-4',
    at: '2026-11-18T16:20:00.000Z',
    operator: '陈若宁',
    module: '角色',
    action: 'grant',
    target: '普通员工',
    result: 'success',
    detail: '',
  },
  {
    id: 'log-seed-5',
    at: '2026-11-19T08:45:00.000Z',
    operator: '陈若宁',
    module: '菜单',
    action: 'config',
    target: '商品管理',
    result: 'success',
    detail: '',
  },
  {
    id: 'log-seed-6',
    at: '2026-11-19T11:02:00.000Z',
    operator: '陈若宁',
    module: '用户',
    action: 'reset',
    target: '全部用户',
    result: 'success',
    detail: '',
  },
]

export function readOperationLogs(): OperationLog[] {
  try {
    const saved = globalThis.localStorage.getItem(storageKey)
    const rows: unknown = saved === null ? null : JSON.parse(saved)
    return Array.isArray(rows) ? rows as OperationLog[] : operationLogSeed
  } catch {
    return operationLogSeed
  }
}

function readLogs(): OperationLog[] {
  return readOperationLogs()
}

function writeLogs(rows: OperationLog[]) {
  globalThis.localStorage.setItem(storageKey, JSON.stringify(rows))
}

/** 追加队列：无 Web Locks 时按调用顺序串行追加，避免并发读改写覆盖旧记录 */
let appendQueue: Promise<void> = Promise.resolve()

/**
 * 追加一条操作记录。日志存储失败时返回 false 但不抛出：
 * 已完成的业务写入不应被反馈成可盲目重试的失败。
 */
export function appendLog(entry: Omit<OperationLog, 'id' | 'at'> & { at?: string }): Promise<boolean> {
  const record: OperationLog = {
    id: crypto.randomUUID(),
    at: entry.at ?? new Date().toISOString(),
    operator: entry.operator,
    module: entry.module,
    action: entry.action,
    target: entry.target,
    result: entry.result,
    detail: entry.detail,
  }
  const task = () => {
    try {
      writeLogs([...readLogs(), record].slice(-maxEntries))
      return true
    } catch {
      return false
    }
  }
  if (globalThis.navigator?.locks) {
    return navigator.locks.request(storageKey, task).then(() => true, () => false)
  }
  const run = appendQueue.then(task, task)
  appendQueue = run.then(() => undefined, () => undefined)
  return run
}

export interface WriteOutcome {
  response: Response
  /** 对象摘要（安全字段，如记录名称） */
  target: string
  /** 可选的补充安全描述 */
  detail?: string
}

export interface WriteMeta {
  module: string
  action: OperationAction
  permission: Permission
}

async function responseMessage(response: Response) {
  const body = await response.clone().json().catch(() => null)
  return typeof body?.message === 'string' ? body.message : '操作失败。'
}

/**
 * 统一写操作入口：先做会话与权限检查，再执行业务写入，最后按结果记录日志。
 * - 无有效会话（401）：不记录、不写入
 * - 缺少权限（403）：记录安全失败摘要，不写入
 * - 业务校验失败：记录失败摘要，不写入
 * - 写入成功：记录成功摘要
 */
export async function guardedWrite(
  request: Request,
  meta: WriteMeta,
  run: (identity: DemoIdentity) => WriteOutcome | Promise<WriteOutcome>,
): Promise<Response> {
  const auth = requirePermission(request, meta.permission)
  if (!auth.ok) {
    if (auth.identity) {
      await appendLog({
        operator: auth.identity.name,
        module: meta.module,
        action: meta.action,
        target: '',
        result: 'failure',
        detail: `权限不足：需要「${meta.permission}」`,
      })
    }
    return auth.response
  }
  const outcome = await run(auth.identity)
  const ok = outcome.response.ok
  await appendLog({
    operator: auth.identity.name,
    module: meta.module,
    action: meta.action,
    target: outcome.target,
    result: ok ? 'success' : 'failure',
    detail: outcome.detail ?? (ok ? '' : await responseMessage(outcome.response)),
  })
  return outcome.response
}
