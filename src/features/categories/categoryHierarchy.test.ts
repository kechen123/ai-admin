import { describe, expect, it } from 'vitest'
import type { ManagedCategory } from './categoryModel'
import {
  ancestorIds, buildCategoryTree, checkParent, collectParentMap, collectSubtreeIds, flattenTree,
  resolveTabEntry,
} from './categoryHierarchy'

function row(id: string, parentId: string | null, sortOrder: number, name = id): ManagedCategory {
  return { id, name, code: id.toUpperCase(), parentId, sortOrder, status: 'active', updatedAt: '2026-11-18T09:00:00.000Z' }
}

/** 三级结构：r1（根）> c1 > g1、g2；c2、r2 同级与排序兜底 */
const rows: ManagedCategory[] = [
  row('r1', null, 10, '办公文具'),
  row('r2', null, 10, 'Beta'),
  row('c1', 'r1', 20, '书写工具'),
  row('c2', 'r1', 5, '文具收纳'),
  row('g1', 'c1', 10, '中性笔'),
  row('g2', 'c1', 20, '铅笔'),
  row('x1', 'c1', 30, 'aaa'),
  row('x2', 'c1', 30, 'bbb'),
]

describe('buildCategoryTree 构树', () => {
  const tree = buildCategoryTree(rows)

  it('根节点为 parentId 为空的记录，同级按排序值升序并稳定兜底', () => {
    expect(tree.length).toBe(2)
    expect(new Set(tree.map((node) => node.id))).toEqual(new Set(['r1', 'r2']))
    // 同排序值（r1、r2 均为 10）下输出确定
    expect(buildCategoryTree(rows).map((node) => node.id)).toEqual(tree.map((node) => node.id))

    const r1 = tree.find((node) => node.id === 'r1')
    // r1 子级：c2（5）先于 c1（20）
    expect(r1?.children.map((node) => node.id)).toEqual(['c2', 'c1'])
  })

  it('三级后代挂载正确，排序值相同按名称稳定兜底', () => {
    const c1 = tree.find((node) => node.id === 'r1')?.children.find((node) => node.id === 'c1')
    expect(c1?.children.map((node) => node.id)).toEqual(['g1', 'g2', 'x1', 'x2'])
    expect(c1?.children[0].children).toEqual([])
    // x1、x2 排序值相同：名称 aaa 先于 bbb
    expect(c1?.children.slice(2).map((node) => node.name)).toEqual(['aaa', 'bbb'])
    expect(flattenTree(tree).map((node) => node.id).sort()).toEqual(rows.map((item) => item.id).sort())
  })

  it('悬空父级按根节点兜底显示', () => {
    const withDangling = buildCategoryTree([...rows, row('d1', 'missing-parent', 1, '悬空')])
    expect(withDangling.some((node) => node.id === 'd1')).toBe(true)
  })
})

describe('collectSubtreeIds 自身及后代', () => {
  it('根节点收集全部三级后代，叶节点只含自身', () => {
    expect([...collectSubtreeIds(rows, 'r1')].sort()).toEqual(['c1', 'c2', 'g1', 'g2', 'r1', 'x1', 'x2'])
    expect([...collectSubtreeIds(rows, 'g1')]).toEqual(['g1'])
  })

  it('中间节点收集到最深一级', () => {
    expect([...collectSubtreeIds(rows, 'c1')].sort()).toEqual(['c1', 'g1', 'g2', 'x1', 'x2'])
  })
})

describe('checkParent 上级校验', () => {
  it('合法换父级（换到根、换到其他分支）允许', () => {
    expect(checkParent(rows, 'g1', null)).toBe('ok')
    expect(checkParent(rows, 'g1', 'r2')).toBe('ok')
    expect(checkParent(rows, 'c1', 'r2')).toBe('ok')
  })

  it('新增时父级存在即可', () => {
    expect(checkParent(rows, undefined, 'c1')).toBe('ok')
    expect(checkParent(rows, undefined, null)).toBe('ok')
  })

  it('自身与后代不可作为上级', () => {
    expect(checkParent(rows, 'c1', 'c1')).toBe('self')
    expect(checkParent(rows, 'c1', 'g1')).toBe('descendant')
    expect(checkParent(rows, 'c1', 'x1')).toBe('descendant')
    expect(checkParent(rows, 'r1', 'g2')).toBe('descendant')
  })

  it('不存在的父级拒绝', () => {
    expect(checkParent(rows, 'c1', 'missing')).toBe('missing')
    expect(checkParent(rows, undefined, 'missing')).toBe('missing')
  })
})

describe('collectParentMap 与 ancestorIds', () => {
  const parentOf = collectParentMap(buildCategoryTree(rows))

  it('记录每节点父级，祖先链自近向远', () => {
    expect(parentOf.get('r1')).toBe(null)
    expect(parentOf.get('c1')).toBe('r1')
    expect(ancestorIds(parentOf, 'g1')).toEqual(['c1', 'r1'])
    expect(ancestorIds(parentOf, 'r1')).toEqual([])
    expect(ancestorIds(parentOf, 'gone')).toEqual([])
  })
})

describe('resolveTabEntry Tab 入口', () => {
  const parentOf = collectParentMap(buildCategoryTree(rows))

  it('优先上次焦点目标，其次其可见祖先', () => {
    expect(resolveTabEntry('g1', new Set(['all', 'r1', 'c1', 'g1']), 'r2', parentOf)).toBe('g1')
    expect(resolveTabEntry('g1', new Set(['all', 'r1', 'r2']), 'r2', parentOf)).toBe('r1')
  })

  it('无可见祖先时回退当前可见选中项（含其可见祖先）', () => {
    expect(resolveTabEntry('g1', new Set(['all', 'r2']), 'r2', parentOf)).toBe('r2')
    expect(resolveTabEntry(null, new Set(['all', 'c1']), 'g1', parentOf)).toBe('c1')
  })

  it('目标被删除或全部隐藏时落到「全部分类」，恒为可见节点', () => {
    expect(resolveTabEntry('gone', new Set(['all', 'r1']), 'all', parentOf)).toBe('all')
    expect(resolveTabEntry('g1', new Set(['all']), 'g1', parentOf)).toBe('all')
  })
})
