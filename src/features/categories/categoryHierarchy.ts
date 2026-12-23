import type { ManagedCategory } from './categoryModel'

export interface CategoryNode extends ManagedCategory {
  children: CategoryNode[]
}

/** 同级排序：排序值升序，名称、ID 稳定兜底（同排序值时结果确定） */
export function compareSiblings(a: ManagedCategory, b: ManagedCategory) {
  return a.sortOrder - b.sortOrder
    || a.name.localeCompare(b.name, 'zh-CN')
    || a.id.localeCompare(b.id)
}

/**
 * 构树：parentId 为 null 的是根节点；parentId 指向不存在的记录时按根节点兜底显示，
 * 正常数据由 Handler 写入校验保证不会有悬空父级。
 */
export function buildCategoryTree(rows: readonly ManagedCategory[]): CategoryNode[] {
  const ids = new Set(rows.map((row) => row.id))
  const nodes = new Map<string, CategoryNode>()
  for (const row of rows) nodes.set(row.id, { ...row, children: [] })
  const roots: CategoryNode[] = []
  for (const node of nodes.values()) {
    const parent = node.parentId !== null && ids.has(node.parentId) ? nodes.get(node.parentId) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  const sort = (list: CategoryNode[]) => {
    list.sort(compareSiblings)
    for (const node of list) sort(node.children)
  }
  sort(roots)
  return roots
}

/** 前序遍历展开为一维列表（上级选项按树序排列用） */
export function flattenTree(nodes: readonly CategoryNode[]): CategoryNode[] {
  const out: CategoryNode[] = []
  const walk = (list: readonly CategoryNode[]) => {
    for (const node of list) {
      out.push(node)
      walk(node.children)
    }
  }
  walk(nodes)
  return out
}

/** 节点 → 父节点 ID 映射（键盘焦点回退与祖先展开用） */
export function collectParentMap(nodes: readonly CategoryNode[]) {
  const parentOf = new Map<string, string | null>()
  const walk = (list: readonly CategoryNode[], parent: string | null) => {
    for (const node of list) {
      parentOf.set(node.id, parent)
      walk(node.children, node.id)
    }
  }
  walk(nodes, null)
  return parentOf
}

/** 祖先链（不含自身，自近向远） */
export function ancestorIds(parentOf: ReadonlyMap<string, string | null>, id: string) {
  const chain: string[] = []
  for (let parent = parentOf.get(id) ?? null; parent; parent = parentOf.get(parent) ?? null) {
    chain.push(parent)
  }
  return chain
}

export function getCategoryTrail(byId: ReadonlyMap<string, ManagedCategory>, id: string) {
  const trail: ManagedCategory[] = []
  const visited = new Set<string>()
  for (let node = byId.get(id); node && !visited.has(node.id); node = byId.get(node.parentId ?? '')) {
    visited.add(node.id)
    trail.push(node)
  }
  return trail.reverse()
}

/**
 * 计算有效的 Tab 入口（恒为可见节点）：
 * 优先上次焦点目标，其次其可见祖先，再次当前可见选中项（含其可见祖先），最后「全部分类」。
 */
export function resolveTabEntry(
  preferred: string | null,
  visibleIds: ReadonlySet<string>,
  selectedId: string,
  parentOf: ReadonlyMap<string, string | null>,
  allId = 'all',
) {
  for (const start of [preferred, selectedId]) {
    if (!start) continue
    for (let id: string | null = start; id; id = parentOf.get(id) ?? null) {
      if (visibleIds.has(id)) return id
    }
  }
  return visibleIds.has(allId) ? allId : [...visibleIds][0] ?? allId
}

/** 收集节点自身及全部后代的 ID（树筛选与「上级分类」排除集共用） */
export function collectSubtreeIds(rows: readonly ManagedCategory[], id: string) {
  const childrenOf = new Map<string | null, string[]>()
  for (const row of rows) {
    const siblings = childrenOf.get(row.parentId) ?? []
    siblings.push(row.id)
    childrenOf.set(row.parentId, siblings)
  }
  const ids = new Set<string>([id])
  const queue = [id]
  while (queue.length) {
    const current = queue.pop()
    if (current === undefined) break
    for (const child of childrenOf.get(current) ?? []) {
      if (!ids.has(child)) {
        ids.add(child)
        queue.push(child)
      }
    }
  }
  return ids
}

export type ParentCheck = 'ok' | 'self' | 'descendant' | 'missing'

/**
 * 校验上级分类：
 * - 合法换父级（含换到根节点）返回 ok
 * - 自身、自身后代返回对应原因（不允许成环）
 * - 不存在的父级返回 missing（拒绝写入）
 */
export function checkParent(rows: readonly ManagedCategory[], id: string | undefined, parentId: string | null): ParentCheck {
  if (parentId === null) return 'ok'
  if (!rows.some((row) => row.id === parentId)) return 'missing'
  if (id === undefined) return 'ok'
  if (parentId === id) return 'self'
  return collectSubtreeIds(rows, id).has(parentId) ? 'descendant' : 'ok'
}
