import { describe, expect, it } from 'vitest'
import { categoryConditions, categoryStatusLabels } from '../categories/categoriesApi'
import { productConditions, productStatusLabels } from '../products/productsApi'
import { normalizeDirectoryQuery } from './useDirectoryList'

describe('normalizeDirectoryQuery 查询归一化（请求与守卫共用）', () => {
  it('非法 status 按「全部状态」处理，合法值保留', () => {
    expect(normalizeDirectoryQuery(new URLSearchParams('status=bogus'), categoryStatusLabels, categoryConditions).status)
      .toBe('all')
    expect(normalizeDirectoryQuery(new URLSearchParams('status=inactive'), categoryStatusLabels, categoryConditions).status)
      .toBe('inactive')
    expect(normalizeDirectoryQuery(new URLSearchParams(), productStatusLabels, productConditions).status).toBe('all')
  })

  it('基础条件读取默认值，关键字去空白', () => {
    const query = normalizeDirectoryQuery(new URLSearchParams('keyword=%20%E7%AC%94%20&page=2&pageSize=20&scenario=error'),
      categoryStatusLabels, categoryConditions)
    expect(query).toMatchObject({ keyword: '笔', status: 'all', page: 2, pageSize: 20, scenario: 'error' })
  })

  it('额外条件按调用方解析：非法值回退默认，合法值保留', () => {
    const categories = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope'), categoryStatusLabels, categoryConditions)
    expect(categories.nodeId).toBe('nope')
    expect(normalizeDirectoryQuery(new URLSearchParams(), categoryStatusLabels, categoryConditions).nodeId).toBe('all')
    const products = normalizeDirectoryQuery(new URLSearchParams('category=不存在'), productStatusLabels, productConditions)
    expect(products.category).toBe('all')
  })

  it('同一输入稳定序列化，守卫与请求的比较基础一致', () => {
    const left = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=bogus'),
      categoryStatusLabels, categoryConditions)
    const right = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=bogus'),
      categoryStatusLabels, categoryConditions)
    expect(JSON.stringify(left)).toBe(JSON.stringify(right))
    expect(left.status).toBe('all')
    const changed = normalizeDirectoryQuery(new URLSearchParams('nodeId=nope&page=2&pageSize=20&status=active'),
      categoryStatusLabels, categoryConditions)
    expect(JSON.stringify(changed)).not.toBe(JSON.stringify(left))
  })
})
