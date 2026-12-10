import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { setupServer } from 'msw/node'
import { departmentHandlers } from '@/mocks/departments/departmentHandlers'
import { dictionaryHandlers } from '@/mocks/dictionaries/dictionaryHandlers'
import { roleHandlers } from '@/mocks/roles/roleHandlers'
import { userHandlers } from '@/mocks/users/userHandlers'
import { demoAdminUserId } from '@/mocks/auth/authAccounts'
import { departmentsStore } from '@/mocks/departments/departmentStore'
import { dictionaryItemsStore, dictionaryTypesStore } from '@/mocks/dictionaries/dictionaryStore'
import { rolesStore } from '@/mocks/roles/roleStore'
import { createSession, removeSession } from '@/mocks/auth/sessionStore'
import { readUsers } from '@/mocks/users/userStore'

/**
 * 共同写入边界的并发回归：
 * 并发分配与删除、建项与删类型在同一锁内基于最新数据校验，不产生悬空外键。
 * （jsdom 无 Web Locks，走 demoStore 的按锁名串行回退，与浏览器同一互斥语义。）
 */

const server = setupServer(...userHandlers, ...roleHandlers, ...departmentHandlers, ...dictionaryHandlers)

let token = ''

function request(path: string, init?: RequestInit) {
  return fetch(new URL(path, window.location.origin), {
    ...init,
    headers: {
      'X-Demo-Session': token,
      ...(init?.body === undefined ? {} : { 'Content-Type': 'application/json' }),
      ...init?.headers,
    },
  })
}

/** 用户的部门、角色及字典项的类型引用都必须指向现存记录 */
function assertNoDanglingReferences() {
  const roleIds = new Set(rolesStore.read().map((role) => role.id))
  const departmentIds = new Set(departmentsStore.read().map((department) => department.id))
  for (const user of readUsers()) {
    if (user.departmentId) {
      expect(departmentIds.has(user.departmentId), `用户 ${user.id} 引用了不存在的部门 ${user.departmentId}`).toBe(true)
    }
    for (const roleId of user.roleIds) {
      expect(roleIds.has(roleId), `用户 ${user.id} 引用了不存在的角色 ${roleId}`).toBe(true)
    }
  }
  const typeIds = new Set(dictionaryTypesStore.read().map((type) => type.id))
  for (const item of dictionaryItemsStore.read()) {
    expect(typeIds.has(item.typeId), `字典项 ${item.id} 引用了不存在的类型 ${item.typeId}`).toBe(true)
  }
}

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
})

afterAll(() => {
  server.close()
})

beforeEach(() => {
  globalThis.localStorage.clear()
  token = createSession(demoAdminUserId).id
})

afterEach(() => {
  removeSession(token)
  server.resetHandlers()
})

describe('关联写入边界（用户 / 角色 / 部门）', () => {
  it('并发分配角色与删除角色不产生悬空引用', async () => {
    // 先建一个无引用的角色，再并发分配给用户 3 与删除该角色
    const created = await request('/api/demo/roles', {
      method: 'POST',
      body: JSON.stringify({ name: '并发角色', code: 'concurrent-role', status: 'active' }),
    })
    expect(created.status).toBe(201)
    const roleId = ((await created.json()) as { id: string }).id

    const [assign, remove] = await Promise.all([
      request('/api/demo/users/3', {
        method: 'PATCH',
        body: JSON.stringify({ roleIds: ['role-staff', roleId] }),
      }),
      request(`/api/demo/roles/${roleId}`, { method: 'DELETE' }),
    ])

    // 串行后必居其一：分配成功则删除被拒（仍有引用），或删除成功则分配被拒（角色不存在）
    expect([assign.status, remove.status].some((status) => status < 300)).toBe(true)
    expect([assign.status, remove.status].some((status) => status >= 400)).toBe(true)
    assertNoDanglingReferences()

    const roleExists = rolesStore.read().some((role) => role.id === roleId)
    const user3 = readUsers().find((user) => user.id === '3')
    // 分配生效当且仅当角色仍在；引用与角色存在性一致
    expect(user3?.roleIds.includes(roleId)).toBe(roleExists)
    if (roleExists) {
      expect(remove.status).toBe(409)
    } else {
      expect(assign.status).toBe(400)
    }
  })

  it('并发删除角色与分配该角色不产生悬空引用', async () => {
    const [remove, assign] = await Promise.all([
      request('/api/demo/roles/role-legacy', { method: 'DELETE' }),
      request('/api/demo/users/5', {
        method: 'PATCH',
        body: JSON.stringify({ roleIds: ['role-legacy'] }),
      }),
    ])
    expect([remove.status, assign.status].some((status) => status < 300)).toBe(true)
    expect([remove.status, assign.status].some((status) => status >= 400)).toBe(true)
    assertNoDanglingReferences()
    // 删除成功（角色无引用）或分配成功（角色仍在），两种顺序下引用都一致
    const legacyExists = rolesStore.read().some((role) => role.id === 'role-legacy')
    const user5 = readUsers().find((user) => user.id === '5')
    expect(Boolean(legacyExists)).toBe(assign.status === 200)
    expect(user5?.roleIds.includes('role-legacy')).toBe(legacyExists)
  })

  it('并发分配部门与删除部门不产生悬空引用', async () => {
    // dept-org 当前有用户关联；并发把用户 3 改派到 dept-org 与删除 dept-org
    const [assign, remove] = await Promise.all([
      request('/api/demo/users/3', {
        method: 'PATCH',
        body: JSON.stringify({ departmentId: 'dept-org' }),
      }),
      request('/api/demo/departments/dept-org', { method: 'DELETE' }),
    ])
    // 部门删除有既有用户关联（seed 用户），删除应被拦下；分配应成功
    expect(assign.status).toBe(200)
    expect(remove.status).toBe(409)
    assertNoDanglingReferences()
    expect(readUsers().find((user) => user.id === '3')?.departmentId).toBe('dept-org')
  })

  it('并发恢复用户种子与删除角色不产生悬空引用', async () => {
    const [reset, remove] = await Promise.all([
      request('/api/demo/users/reset', { method: 'POST' }),
      request('/api/demo/roles/role-ops', { method: 'DELETE' }),
    ])
    // 恢复种子会重建 role-ops 引用；删除或被引用校验拦下，或在恢复前完成但恢复只写入现存角色
    expect([reset.status, remove.status]).toContain(200)
    assertNoDanglingReferences()
  })
})

describe('字典写入边界（类型 / 字典项）', () => {
  it('并发建项与删类型不产生悬空引用', async () => {
    const created = await request('/api/demo/dictionaries', {
      method: 'POST',
      body: JSON.stringify({ name: '并发类型', code: 'concurrent-type', status: 'active' }),
    })
    expect(created.status).toBe(201)
    const typeId = ((await created.json()) as { id: string }).id

    const [item, remove] = await Promise.all([
      request(`/api/demo/dictionaries/${typeId}/items`, {
        method: 'POST',
        body: JSON.stringify({
          typeId, code: 'one', name: '一', value: '1', sortOrder: 1, status: 'active',
        }),
      }),
      request(`/api/demo/dictionaries/${typeId}`, { method: 'DELETE' }),
    ])

    // 串行后必居其一：建项成功则删类型被拒（仍有字典项），或删类型成功则建项被拒（类型不存在）
    assertNoDanglingReferences()

    const typeExists = dictionaryTypesStore.read().some((type) => type.id === typeId)
    const itemsOfType = dictionaryItemsStore.read().filter((entry) => entry.typeId === typeId)
    if (typeExists) {
      expect(item.status).toBe(201)
      expect(itemsOfType.length).toBe(1)
      expect(remove.status).toBe(409)
    } else {
      expect(item.status).toBe(404)
      expect(remove.status).toBe(200)
      expect(itemsOfType.length).toBe(0)
    }
  })

  it('并发删项与删类型不产生悬空引用', async () => {
    // user-status 类型下有 seed 字典项；并发删除其中一个字典项与整个类型
    const items = dictionaryItemsStore.read().filter((entry) => entry.typeId === 'dict-user-status')
    expect(items.length).toBeGreaterThan(0)

    const [removeItem, removeType] = await Promise.all([
      request(`/api/demo/dictionaries/items/${items[0].id}`, { method: 'DELETE' }),
      request('/api/demo/dictionaries/dict-user-status', { method: 'DELETE' }),
    ])
    expect([removeItem.status, removeType.status]).toContain(200)
    assertNoDanglingReferences()
    // 类型被删时必须连带无剩余项被引用；类型仍在时其项数自洽
    const typeExists = dictionaryTypesStore.read().some((type) => type.id === 'dict-user-status')
    const remaining = dictionaryItemsStore.read().filter((entry) => entry.typeId === 'dict-user-status')
    if (typeExists) {
      expect(remaining.length).toBe(items.length - (removeItem.status === 200 ? 1 : 0))
    } else {
      expect(remaining.length).toBe(0)
    }
  })
})
