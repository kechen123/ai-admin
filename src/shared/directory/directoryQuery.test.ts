import { describe, expect, it } from 'vitest'
import { readChoiceParam, readStringParam } from '@/shared/query/listQuery'
import { normalizeDirectoryQuery } from './directoryQuery'
import type { DirectoryConditions } from './directoryQuery'

const statusLabels = { active: '启用', inactive: '停用' }
const treeConditions: DirectoryConditions<{ nodeId: string }> = {
  defaults: { nodeId: 'all' },
  parse: (params) => ({ nodeId: readStringParam(params, 'nodeId', 'all') }),
}
const categoryConditions: DirectoryConditions<{ category: string }> = {
  defaults: { category: 'all' },
  parse: (params) => ({ category: readChoiceParam(params, 'category', ['all', '办公文具'], 'all') }),
}

describe('normalizeDirectoryQuery 查询归一化（请求与守卫共用）', () => {
  it('非法 status 按「全部状态」处理，合法值保留', () => {
    expect(normalizeDirectoryQuery(new URLSearchParams('status=bogus'), statusLabels, treeConditions).status)
      .toBe('all')
    expect(normalizeDirectoryQuery(new URLSearchParams('status=inactive'), statusLabels, treeConditions).status)
      .toBe('inactive')
    expect(normalizeDirectoryQuery(new URLSearchParams(), statusLabels, categoryConditions).status).toBe('all')
  })

  it('基础条件读取默认值，关键字去空白', () => {
    const query = normalizeDirectoryQuery(new URLSearchParams('keyword=%20%E7%AC%94%20&page=2&pageSize=20&scenario=error'),
      statusLabels, treeConditions)
    expect(query).toMatchObject({ keyword: '笔', status: 'all', page: 2, pageSize: 20, scenario: 'error' })
  })

  it('额外条件按调用方解析：非法值回退默认，合法值保留', () => {
    const categories = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope'), statusLabels, treeConditions)
    expect(categories.nodeId).toBe('nope')
    expect(normalizeDirectoryQuery(new URLSearchParams(), statusLabels, treeConditions).nodeId).toBe('all')
    const products = normalizeDirectoryQuery(new URLSearchParams('category=不存在'), statusLabels, categoryConditions)
    expect(products.category).toBe('all')
  })

  it('同一输入稳定序列化，守卫与请求的比较基础一致', () => {
    const left = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=bogus'),
      statusLabels, treeConditions)
    const right = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=bogus'),
      statusLabels, treeConditions)
    expect(JSON.stringify(left)).toBe(JSON.stringify(right))
    expect(left.status).toBe('all')
    const changed = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=active'),
      statusLabels, treeConditions)
    expect(JSON.stringify(changed)).not.toBe(JSON.stringify(left))
  })
})
