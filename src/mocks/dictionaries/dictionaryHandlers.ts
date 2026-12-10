import { http, HttpResponse } from 'msw'
import { dictionariesUrl } from '@/features/system/dictionaries/dictionaryModel'
import type { DictionaryItemFields, DictionaryTypeFields, ManagedDictionaryItem } from '@/features/system/dictionaries/dictionaryModel'
import { requirePermission } from '@/mocks/auth/authGuard'
import { demoList, mockError, withDemoDelay } from '@/mocks/store/demoStore'
import { dictionaryItemsStore, dictionaryTypesStore } from './dictionaryStore'
import { guardedWrite } from '@/mocks/logs/operationLog'
import type { OperationAction } from '@/features/system/logs/logModel'
import type { WriteOutcome } from '@/mocks/logs/operationLog'

const missingType = '该字典类型已不存在。'
const missingItem = '该字典项已不存在。'
const hasItems = '该字典类型下仍有字典项，请先删除或调整字典项。'

/** 项编码和值在同一类型内唯一 */
function duplicateItem(rows: ManagedDictionaryItem[], typeId: string, id: string | undefined, fields: DictionaryItemFields) {
  return rows.some((row) =>
    row.id !== id && row.typeId === typeId
    && (row.code.toLowerCase() === fields.code.toLowerCase() || row.value === fields.value))
}

async function writeType(request: Request, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<DictionaryTypeFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的字典类型。'), target: id ?? '' }
  }
  const rows = dictionaryTypesStore.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return { response: mockError(missingType, 404), target: id }

  const fields = { ...current, ...body }
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const status = fields.status
  const fail = (response: Response): WriteOutcome => ({ response, target: name || (id ?? '') })
  if (name.length < 1 || name.length > 30) return fail(mockError('类型名称须为 1–30 个字符。', 400, 'name'))
  if (!/^[a-zA-Z0-9_-]{2,30}$/.test(code)) return fail(mockError('类型编码须为 2–30 个字母、数字、连字符或下划线。', 400, 'code'))
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (rows.some((row) => row.id !== id && row.code.toLowerCase() === code.toLowerCase())) {
    return fail(mockError('该类型编码已被其他字典类型使用。', 409, 'code'))
  }

  const type = {
    id: id ?? crypto.randomUUID(), name, code, status,
    updatedAt: new Date().toISOString(),
  }
  dictionaryTypesStore.write([type, ...rows.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(type, { status: current ? 200 : 201 }), target: name }
}

async function writeItem(request: Request, typeId: string, id?: string): Promise<WriteOutcome> {
  const body = await request.json().catch(() => null) as Partial<DictionaryItemFields> | null
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { response: mockError('请输入有效的字典项。'), target: id ?? '' }
  }
  const rows = dictionaryItemsStore.read()
  const current = rows.find((row) => row.id === id)
  if (id && !current) return { response: mockError(missingItem, 404), target: id }
  const ownerType = dictionaryTypesStore.read().find((entry) => entry.id === typeId)
  if (!ownerType) return { response: mockError(missingType, 404), target: id ?? '' }

  const fields = { ...current, ...body, typeId }
  const code = typeof fields.code === 'string' ? fields.code.trim() : ''
  const name = typeof fields.name === 'string' ? fields.name.trim() : ''
  const value = typeof fields.value === 'string' ? fields.value.trim() : ''
  const { sortOrder, status } = fields
  const fail = (response: Response): WriteOutcome => ({ response, target: name || value || (id ?? '') })
  if (!/^\S{1,50}$/.test(code)) return fail(mockError('项编码须为 1–50 个非空白字符。', 400, 'code'))
  if (name.length < 1 || name.length > 50) return fail(mockError('项名称须为 1–50 个字符。', 400, 'name'))
  if (!/^\S{1,50}$/.test(value)) return fail(mockError('项值须为 1–50 个非空白字符。', 400, 'value'))
  if (typeof sortOrder !== 'number' || !Number.isSafeInteger(sortOrder)) {
    return fail(mockError('排序值须为安全范围内的整数。', 400, 'sortOrder'))
  }
  if (status !== 'active' && status !== 'inactive') return fail(mockError('请选择状态。', 400, 'status'))
  if (duplicateItem(rows, typeId, id, { ...fields, code, name, value } as DictionaryItemFields)) {
    return fail(mockError('项编码或项值在同一类型内已存在。', 409, 'code'))
  }

  const item = {
    id: id ?? crypto.randomUUID(), typeId, code, name, value, sortOrder, status,
    updatedAt: new Date().toISOString(),
  }
  dictionaryItemsStore.write([item, ...rows.filter((entry) => entry.id !== id)])
  return { response: HttpResponse.json(item, { status: current ? 200 : 201 }), target: name }
}

/** 状态变化按启用 / 停用记录操作类型 */
async function writeAction(request: Request): Promise<OperationAction> {
  const peek = await request.clone().json().catch(() => null) as { status?: unknown } | null
  const statusOnly = peek !== null && typeof peek === 'object' && !Array.isArray(peek)
    && Object.keys(peek).length === 1 && typeof peek.status === 'string'
  return statusOnly ? (peek.status === 'active' ? 'enable' : 'disable') : 'update'
}

export const dictionaryHandlers = [
  http.get(dictionariesUrl, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'dictionaries:view')
    if (!denied.ok) return denied.response
    const items = dictionaryItemsStore.read()
    return demoList(request, dictionaryTypesStore.read().map((type) => ({
      ...type,
      itemCount: items.filter((item) => item.typeId === type.id).length,
    })), (type, query) => {
      const keyword = query.keyword.toLowerCase()
      return (query.status === 'all' || type.status === query.status) &&
        (type.name.toLowerCase().includes(keyword) || type.code.toLowerCase().includes(keyword))
    }, {
      name: (type) => type.name, code: (type) => type.code,
      itemCount: (type) => type.itemCount, status: (type) => type.status,
    })
  })),
  // 消费查询（独立权限）：启用类型下启用且稳定排序的条目
  http.get(`${dictionariesUrl}/options`, ({ request }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'dictionaries:consume')
    if (!denied.ok) return denied.response
    const code = new URL(request.url).searchParams.get('code')?.trim() ?? ''
    const type = dictionaryTypesStore.read().find((entry) => entry.code === code)
    if (!type) return mockError('字典类型不存在。', 404, 'code')
    if (type.status !== 'active') return HttpResponse.json({ options: [] })
    const options = dictionaryItemsStore.read()
      .filter((item) => item.typeId === type.id && item.status === 'active')
      .sort((left, right) => left.sortOrder - right.sortOrder || left.code.localeCompare(right.code))
      .map((item) => ({ code: item.code, name: item.name, value: item.value }))
    return HttpResponse.json({ options })
  })),
  http.get(`${dictionariesUrl}/:id/items`, ({ request, params }) => withDemoDelay(() => {
    const denied = requirePermission(request, 'dictionaries:view')
    if (!denied.ok) return denied.response
    const typeId = String(params.id)
    if (!dictionaryTypesStore.read().some((entry) => entry.id === typeId)) {
      return mockError(missingType, 404)
    }
    const items = dictionaryItemsStore.read()
      .filter((item) => item.typeId === typeId)
      .sort((left, right) => left.sortOrder - right.sortOrder || left.code.localeCompare(right.code))
    return HttpResponse.json({ items })
  })),
  http.post(dictionariesUrl, ({ request }) => dictionaryTypesStore.mutate(() => guardedWrite(
    request, { module: '字典', action: 'create', permission: 'dictionaries:create' },
    () => writeType(request),
  ))),
  http.patch(`${dictionariesUrl}/:id`, ({ request, params }) => dictionaryTypesStore.mutate(async () => {
    const action = await writeAction(request)
    return guardedWrite(
      request, { module: '字典', action, permission: 'dictionaries:update' },
      () => writeType(request, String(params.id)),
    )
  })),
  http.delete(`${dictionariesUrl}/:id`, ({ request, params }) => dictionaryTypesStore.mutate(() => guardedWrite(
    request, { module: '字典', action: 'delete', permission: 'dictionaries:delete' },
    () => {
      const id = String(params.id)
      const rows = dictionaryTypesStore.read()
      const current = rows.find((row) => row.id === id)
      if (!current) return { response: mockError(missingType, 404), target: id }
      // 类型仍有项时拒绝删除，给出可执行的处理提示
      if (dictionaryItemsStore.read().some((item) => item.typeId === id)) {
        return { response: mockError(hasItems, 409), target: current.name }
      }
      dictionaryTypesStore.write(rows.filter((row) => row.id !== id))
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
  http.post(`${dictionariesUrl}/:id/items`, ({ request, params }) => dictionaryItemsStore.mutate(() => guardedWrite(
    request, { module: '字典', action: 'create', permission: 'dictionaries:create' },
    () => writeItem(request, String(params.id)),
  ))),
  http.patch(`${dictionariesUrl}/items/:id`, ({ request, params }) => dictionaryItemsStore.mutate(async () => {
    const action = await writeAction(request)
    return guardedWrite(
      request, { module: '字典', action, permission: 'dictionaries:update' },
      () => {
        const id = String(params.id)
        const current = dictionaryItemsStore.read().find((row) => row.id === id)
        return writeItem(request, current?.typeId ?? '', id)
      },
    )
  })),
  http.delete(`${dictionariesUrl}/items/:id`, ({ request, params }) => dictionaryItemsStore.mutate(() => guardedWrite(
    request, { module: '字典', action: 'delete', permission: 'dictionaries:delete' },
    () => {
      const id = String(params.id)
      const rows = dictionaryItemsStore.read()
      const current = rows.find((row) => row.id === id)
      if (!current) return { response: mockError(missingItem, 404), target: id }
      dictionaryItemsStore.write(rows.filter((row) => row.id !== id))
      return { response: HttpResponse.json({ id }), target: current.name }
    },
  ))),
]
