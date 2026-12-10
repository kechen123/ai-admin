import { describe, expect, it } from 'vitest'
import {
  buildTree, checkParent, collectSubtreeIds, compareSiblings, flattenTree,
} from './hierarchy'
import type { HierarchyRow } from './hierarchy'

const row = (id: string, parentId: string | null, sortOrder: number, name = id): HierarchyRow =>
  ({ id, parentId, sortOrder, name })

const rows: HierarchyRow[] = [
  row('a', null, 10, '甲部门'),
  row('b', 'a', 20, '乙部门'),
  row('c', 'b', 30, '丙部门'),
  row('d', 'a', 5, '丁部门'),
]

describe('buildTree / flattenTree', () => {
  it('构树后按同级排序稳定输出，前序遍历展开', () => {
    const tree = buildTree(rows)
    expect(tree.map((node) => node.id)).toEqual(['a'])
    expect(tree[0].children.map((node) => node.id)).toEqual(['d', 'b'])
    expect(flattenTree(tree).map((node) => node.id)).toEqual(['a', 'd', 'b', 'c'])
  })

  it('悬空父级按根节点兜底显示', () => {
    const tree = buildTree([row('x', 'missing', 1, '外层')])
    expect(tree.map((node) => node.id)).toEqual(['x'])
  })
})

describe('compareSiblings', () => {
  it('排序值相同时按名称、ID 稳定兜底', () => {
    const list = [row('n2', null, 1, '同名'), row('n1', null, 1, '同名'), row('n3', null, 1, '别名')]
    expect([...list].sort(compareSiblings).map((entry) => entry.id)).toEqual(['n3', 'n1', 'n2'])
  })
})

describe('collectSubtreeIds', () => {
  it('收集自身及全部后代', () => {
    expect([...collectSubtreeIds(rows, 'a')].sort()).toEqual(['a', 'b', 'c', 'd'])
    expect([...collectSubtreeIds(rows, 'b')].sort()).toEqual(['b', 'c'])
    expect([...collectSubtreeIds(rows, 'c')].sort()).toEqual(['c'])
  })
})

describe('checkParent', () => {
  it('根节点与合法换父级通过', () => {
    expect(checkParent(rows, 'c', null)).toBe('ok')
    expect(checkParent(rows, 'c', 'd')).toBe('ok')
    expect(checkParent(rows, undefined, 'a')).toBe('ok')
  })

  it('自身与后代作为上级被拒绝', () => {
    expect(checkParent(rows, 'b', 'b')).toBe('self')
    expect(checkParent(rows, 'a', 'c')).toBe('descendant')
    expect(checkParent(rows, 'a', 'b')).toBe('descendant')
  })

  it('不存在的上级被拒绝', () => {
    expect(checkParent(rows, 'c', 'missing')).toBe('missing')
    expect(checkParent(rows, undefined, 'missing')).toBe('missing')
  })
})
