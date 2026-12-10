import { describe, expect, it } from 'vitest'
import {
  applyListQueryUpdate, applyResolvedPage, listQueryDefaults, readChoiceParam, readListQuery,
  readStringParam,
} from './listQuery'

describe('readListQuery 查询状态解析', () => {
  it('缺失参数回退默认值', () => {
    expect(readListQuery(new URLSearchParams())).toEqual({
      keyword: '', status: 'all', page: 1, pageSize: 10, sort: 'updatedAt', order: 'desc', scenario: 'normal',
    })
    expect(readListQuery(new URLSearchParams())).toMatchObject(listQueryDefaults)
  })

  it('合法参数按原值读取', () => {
    const query = readListQuery(new URLSearchParams('keyword=%20收纳%20&status=inactive&page=3&pageSize=20&sort=stock&order=asc&scenario=error'))
    expect(query).toEqual({
      keyword: '收纳', status: 'inactive', page: 3, pageSize: 20, sort: 'stock', order: 'asc', scenario: 'error',
    })
  })

  it('非法值回退默认值', () => {
    for (const search of ['page=0', 'page=-2', 'page=1.5', 'page=x', 'page=9007199254740992']) {
      expect(readListQuery(new URLSearchParams(search)).page, search).toBe(1)
    }
    for (const search of ['pageSize=13', 'pageSize=0', 'pageSize=x']) {
      expect(readListQuery(new URLSearchParams(search)).pageSize, search).toBe(10)
    }
    expect(readListQuery(new URLSearchParams('order=up')).order).toBe('desc')
    expect(readListQuery(new URLSearchParams('scenario=bogus')).scenario).toBe('normal')
  })
})

describe('额外条件解析', () => {
  const values = ['all', '办公文具', '数码配件'] as const

  it('readChoiceParam 覆盖缺失、非法和合法值', () => {
    expect(readChoiceParam(new URLSearchParams(), 'category', values, 'all')).toBe('all')
    expect(readChoiceParam(new URLSearchParams('category=不存在'), 'category', values, 'all')).toBe('all')
    expect(readChoiceParam(new URLSearchParams('category=数码配件'), 'category', values, 'all')).toBe('数码配件')
  })

  it('readStringParam 覆盖缺失、空白和合法值', () => {
    expect(readStringParam(new URLSearchParams(), 'nodeId', 'all')).toBe('all')
    expect(readStringParam(new URLSearchParams('nodeId=%20%20'), 'nodeId', 'all')).toBe('all')
    expect(readStringParam(new URLSearchParams('nodeId=category-5'), 'nodeId', 'all')).toBe('category-5')
  })
})

describe('applyListQueryUpdate 序列化', () => {
  const extraDefaults = { category: 'all' }

  it('与默认值相同的条件从 URL 省略', () => {
    const next = applyListQueryUpdate(new URLSearchParams('page=2&keyword=%E6%94%B6'), {
      keyword: '', status: 'all', page: 1, pageSize: 10, category: 'all',
    }, extraDefaults)
    expect(next.toString()).toBe('')
  })

  it('非默认值写入 URL，额外条件按调用方默认值省略', () => {
    const next = applyListQueryUpdate(new URLSearchParams(), {
      keyword: '笔', status: 'active', page: 2, pageSize: 20, category: '办公文具',
    }, extraDefaults)
    expect(Object.fromEntries(next)).toEqual({
      keyword: '笔', status: 'active', page: '2', pageSize: '20', category: '办公文具',
    })
    const cleared = applyListQueryUpdate(next, { category: 'all' }, extraDefaults)
    expect(cleared.has('category')).toBe(false)
  })

  it('保留未涉及的 URL 参数', () => {
    const next = applyListQueryUpdate(new URLSearchParams('nodeId=category-5&scenario=error&other=keep'), { page: 3 })
    expect(Object.fromEntries(next)).toEqual({ nodeId: 'category-5', scenario: 'error', other: 'keep', page: '3' })
  })

  it('搜索字面值 all 保留（仅省略等于默认值的条件）', () => {
    const next = applyListQueryUpdate(new URLSearchParams(), { keyword: 'all' })
    expect(Object.fromEntries(next)).toEqual({ keyword: 'all' })
    expect(applyListQueryUpdate(next, { keyword: '' }).has('keyword')).toBe(false)
    expect(applyListQueryUpdate(new URLSearchParams('keyword=all'), { status: 'all' }).toString()).toBe('keyword=all')
  })
})

describe('applyResolvedPage 分页回退', () => {
  it('第 1 页省略参数，其余页写回，保留业务条件', () => {
    expect(applyResolvedPage(new URLSearchParams('page=9&nodeId=category-5'), 1).toString()).toBe('nodeId=category-5')
    expect(applyResolvedPage(new URLSearchParams('nodeId=category-5'), 2).toString()).toBe('nodeId=category-5&page=2')
  })

  it('与节点条件清理互不覆盖', () => {
    const start = new URLSearchParams('page=9&nodeId=nope&keyword=%E7%AC%94')
    const dropNode = applyListQueryUpdate(start, { nodeId: 'all' }, { nodeId: 'all' })
    const first = applyResolvedPage(dropNode, 1)
    const second = applyListQueryUpdate(applyResolvedPage(start, 1), { nodeId: 'all' }, { nodeId: 'all' })
    expect(first.toString()).toBe('keyword=%E7%AC%94')
    expect(second.toString()).toBe(first.toString())
  })
})
