import { describe, expect, it } from 'vitest'
import {
  allPermissions, hasPermission, isPermission, resolvePermissions,
} from './permissions'
import type { RolePermissionSource } from './permissions'

describe('权限目录', () => {
  it('目录值唯一且均为合法权限', () => {
    expect(new Set(allPermissions).size).toBe(allPermissions.length)
    for (const permission of allPermissions) expect(isPermission(permission)).toBe(true)
    expect(isPermission('users:drop-table')).toBe(false)
    expect(isPermission(123)).toBe(false)
  })
})

describe('hasPermission', () => {
  it('页面访问权限缺省表示仅需登录', () => {
    expect(hasPermission([], undefined)).toBe(true)
    expect(hasPermission(['users:view'], undefined)).toBe(true)
  })

  it('按授权集合判断操作权限', () => {
    expect(hasPermission(['users:view'], 'users:view')).toBe(true)
    expect(hasPermission(['users:view'], 'users:delete')).toBe(false)
    expect(hasPermission([], 'users:view')).toBe(false)
  })
})

describe('resolvePermissions', () => {
  const roles: RolePermissionSource[] = [
    { id: 'role-a', status: 'active', permissions: ['users:view', 'products:view'] },
    { id: 'role-b', status: 'active', permissions: ['products:view', 'categories:view'] },
    { id: 'role-off', status: 'inactive', permissions: ['logs:view'] },
    { id: 'role-bad', status: 'active', permissions: ['users:view', 'not-a-permission'] },
  ]

  it('多角色取启用角色授权的并集', () => {
    const permissions = resolvePermissions({ roleIds: ['role-a', 'role-b'], fullAccess: false }, roles)
    expect(permissions.sort()).toEqual(['categories:view', 'products:view', 'users:view'])
  })

  it('停用角色不贡献权限，未知角色被忽略', () => {
    const permissions = resolvePermissions({ roleIds: ['role-off', 'missing', 'role-a'], fullAccess: false }, roles)
    expect(permissions.sort()).toEqual(['products:view', 'users:view'])
  })

  it('非法权限值在并集时被过滤', () => {
    expect(resolvePermissions({ roleIds: ['role-bad'], fullAccess: false }, roles)).toEqual(['users:view'])
  })

  it('完全授权账号恒返回全部权限', () => {
    expect(resolvePermissions({ roleIds: [], fullAccess: true }, roles)).toEqual([...allPermissions])
    expect(resolvePermissions({ roleIds: ['role-off'], fullAccess: true }, roles)).toEqual([...allPermissions])
  })
})
