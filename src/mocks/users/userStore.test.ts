import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { resolvePermissions } from '@/app/auth/permissions'
import type { ManagedUser } from '@/features/users/userModel'
import { roleSeed } from '@/mocks/roles/roleSeed'
import { readUsers, restoreUserRows, writeUsers } from './userStore'
import { userSeed } from './userSeed'

const storageKey = 'ai-admin:demo-users-v1'

/** v1 实际旧结构：部门为名称字段、缺失 roleIds */
interface LegacyRow {
  id: string
  name: string
  email: string
  department: string
  status: string
  notes: string
  updatedAt: string
}

function legacyRow(id: string, name: string, email: string, department: string): LegacyRow {
  return { id, name, email, department, status: 'active', notes: 'v1 保留的备注', updatedAt: '2026-11-01T08:00:00.000Z' }
}

function seedLegacyStorage(rows: LegacyRow[]) {
  globalThis.localStorage.setItem(storageKey, JSON.stringify(rows))
}

describe('v1 用户记录迁移', () => {
  beforeEach(() => {
    globalThis.localStorage.clear()
  })
  afterEach(() => {
    globalThis.localStorage.clear()
  })

  it('缺失 roleIds 的已知演示用户恢复默认角色关联', () => {
    seedLegacyStorage([
      legacyRow('2', '陈若宁', 'user02@example.com', '工程研发'),
      legacyRow('3', '周亦舟', 'user03@example.com', '客户运营'),
      legacyRow('4', '宋清禾', 'user04@example.com', '组织行政'),
    ])
    const byId = new Map(readUsers().map((user) => [user.id, user]))
    expect(byId.get('2')?.roleIds).toEqual(['role-admin'])
    expect(byId.get('3')?.roleIds).toEqual(['role-staff'])
    expect(byId.get('4')?.roleIds).toEqual(['role-viewer'])
  })

  it('迁移保留用户资料与 v1 部门名称映射', () => {
    seedLegacyStorage([legacyRow('3', '周亦舟', 'user03@example.com', '客户运营')])
    const user = readUsers().find((row) => row.id === '3')
    expect(user?.name).toBe('周亦舟')
    expect(user?.email).toBe('user03@example.com')
    expect(user?.notes).toBe('v1 保留的备注')
    expect(user?.departmentId).toBe('dept-cs')
  })

  it('新版明确存储的空数组保持为空，不回填默认关联', () => {
    const explicit: ManagedUser = {
      id: '3', name: '周亦舟', email: 'user03@example.com', departmentId: 'dept-cs',
      status: 'active', notes: '', roleIds: [], updatedAt: '2026-11-10T08:00:00.000Z',
    }
    writeUsers([explicit])
    const user = readUsers().find((row) => row.id === '3')
    expect(user?.roleIds).toEqual([])
  })

  it('未知用户的缺失 roleIds 回退空关联', () => {
    seedLegacyStorage([legacyRow('999', '临时用户', 'temp@example.com', '产品设计')])
    const user = readUsers().find((row) => row.id === '999')
    expect(user?.roleIds).toEqual([])
  })

  it('按实际旧结构迁移后三种演示账号访问不同', () => {
    seedLegacyStorage([
      legacyRow('2', '陈若宁', 'user02@example.com', '工程研发'),
      legacyRow('3', '周亦舟', 'user03@example.com', '客户运营'),
      legacyRow('4', '宋清禾', 'user04@example.com', '组织行政'),
    ])
    const byId = new Map(readUsers().map((user) => [user.id, user]))
    const permissionsOf = (id: string) => resolvePermissions({
      roleIds: byId.get(id)?.roleIds ?? [],
      fullAccess: id === '2',
    }, roleSeed)

    const admin = permissionsOf('2')
    const staff = permissionsOf('3')
    const viewer = permissionsOf('4')
    // 管理员完全授权
    expect(admin).toContain('users:delete')
    expect(admin).toContain('roles:grant')
    expect(admin).toContain('logs:view')
    // 普通员工：可查看用户、编辑商品，不能删除用户或管理角色
    expect(staff).toContain('users:view')
    expect(staff).toContain('products:update')
    expect(staff).not.toContain('users:delete')
    expect(staff).not.toContain('roles:update')
    // 只读人员：仅商品 / 分类查看，不能查看用户
    expect(viewer).toContain('products:view')
    expect(viewer).not.toContain('users:view')
    expect(viewer).not.toContain('products:update')
    expect(staff.length).toBeGreaterThan(viewer.length)
  })
})

describe('restoreUserRows', () => {
  const validRoleIds = new Set(roleSeed.map((role) => role.id))
  const validDepartmentIds = new Set(['dept-design', 'dept-engineering', 'dept-cs', 'dept-org'])

  it('保留现有角色关联与明确存储的空数组', () => {
    const existing = new Map<string, ManagedUser>([['3', {
      id: '3', name: '周亦舟', email: 'user03@example.com', departmentId: 'dept-cs',
      status: 'active', notes: '', roleIds: ['role-ops'], updatedAt: '2026-11-10T08:00:00.000Z',
    }], ['4', {
      id: '4', name: '宋清禾', email: 'user04@example.com', departmentId: 'dept-org',
      status: 'active', notes: '', roleIds: [], updatedAt: '2026-11-10T08:00:00.000Z',
    }]])
    const restored = new Map(restoreUserRows(existing, validRoleIds, validDepartmentIds).map((row) => [row.id, row]))
    expect(restored.get('3')?.roleIds).toEqual(['role-ops'])
    expect(restored.get('4')?.roleIds).toEqual([])
  })

  it('缺失引用回退种子值，未知引用过滤', () => {
    const existing = new Map<string, ManagedUser>([['3', {
      id: '3', name: '周亦舟', email: 'user03@example.com', departmentId: 'dept-removed',
      status: 'active', notes: '', roleIds: ['role-staff', 'role-deleted'], updatedAt: '2026-11-10T08:00:00.000Z',
    }]])
    const restored = restoreUserRows(existing, validRoleIds, validDepartmentIds)
    const user = restored.find((row) => row.id === '3')
    // 部门引用失效回退种子部门；角色引用失效过滤
    expect(user?.departmentId).toBe(userSeed.find((seed) => seed.id === '3')?.departmentId)
    expect(user?.roleIds).toEqual(['role-staff'])
  })

  it('恢复种子后默认管理员始终保留管理员角色', () => {
    const existing = new Map<string, ManagedUser>([['2', {
      id: '2', name: '陈若宁', email: 'user02@example.com', departmentId: 'dept-engineering',
      status: 'active', notes: '', roleIds: ['role-staff'], updatedAt: '2026-11-10T08:00:00.000Z',
    }]])
    const restored = restoreUserRows(existing, validRoleIds, validDepartmentIds)
    const admin = restored.find((row) => row.id === '2')
    expect(admin?.roleIds).toContain('role-admin')
    expect(admin?.roleIds).toContain('role-staff')
  })

  it('恢复结果覆盖全部种子用户', () => {
    const restored = restoreUserRows(new Map(), validRoleIds, validDepartmentIds)
    expect(restored).toHaveLength(userSeed.length)
  })
})
