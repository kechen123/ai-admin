import { describe, expect, it } from 'vitest'
import { normalizeRolePermissions } from './roleModel'

describe('normalizeRolePermissions', () => {
  it('接受权限目录内的值并按目录顺序稳定排序、去重', () => {
    expect(normalizeRolePermissions(['products:view', 'users:view', 'products:view']))
      .toEqual(['users:view', 'products:view'])
  })

  it('空数组表示未授予任何权限', () => {
    expect(normalizeRolePermissions([])).toEqual([])
  })

  it('混入非法值时整体拒绝', () => {
    expect(normalizeRolePermissions(['users:view', 'users:drop-table'])).toBeNull()
    expect(normalizeRolePermissions(['users:view', 1])).toBeNull()
  })

  it('非数组输入拒绝', () => {
    expect(normalizeRolePermissions('users:view')).toBeNull()
    expect(normalizeRolePermissions(null)).toBeNull()
    expect(normalizeRolePermissions(undefined)).toBeNull()
    expect(normalizeRolePermissions({})).toBeNull()
  })
})
