/**
 * 通用层级纯逻辑（部门、菜单等树形业务共用的结构计算）。
 * 只依赖结构字段（id / parentId / sortOrder / name），不含任何实体分支；
 * 分类管理沿用其自有实现，新增树形业务按需引用本模块。
 */

export interface HierarchyRow {
  id: string
  parentId: string | null
  sortOrder: number
  name: string
}

export type HierarchyNode<T extends HierarchyRow> = T & {
  children: HierarchyNode<T>[]
}

/** 同级排序：排序值升序，名称、ID 稳定兜底（同排序值时结果确定） */
export function compareSiblings<T extends HierarchyRow>(a: T, b: T) {
  return a.sortOrder - b.sortOrder
    || a.name.localeCompare(b.name, 'zh-CN')
    || a.id.localeCompare(b.id)
}

/**
 * 构树：parentId 为 null 的是根节点；parentId 指向不存在的记录时按根节点兜底显示，
 * 正常数据由写入校验保证不会有悬空父级。
 */
export function buildTree<T extends HierarchyRow>(rows: readonly T[]): HierarchyNode<T>[] {
  const ids = new Set(rows.map((row) => row.id))
  const nodes = new Map<string, HierarchyNode<T>>()
  for (const row of rows) nodes.set(row.id, { ...row, children: [] })
  const roots: HierarchyNode<T>[] = []
  for (const node of nodes.values()) {
    const parent = node.parentId !== null && ids.has(node.parentId) ? nodes.get(node.parentId) : undefined
    if (parent) parent.children.push(node)
    else roots.push(node)
  }
  const sort = (list: HierarchyNode<T>[]) => {
    list.sort(compareSiblings)
    for (const node of list) sort(node.children)
  }
  sort(roots)
  return roots
}

/** 前序遍历展开为一维列表（上级选项按树序排列用） */
export function flattenTree<T extends HierarchyRow>(nodes: readonly HierarchyNode<T>[]): HierarchyNode<T>[] {
  const out: HierarchyNode<T>[] = []
  const walk = (list: readonly HierarchyNode<T>[]) => {
    for (const node of list) {
      out.push(node)
      walk(node.children)
    }
  }
  walk(nodes)
  return out
}

/** 节点 → 父节点 ID 映射（键盘焦点回退与祖先展开用） */
export function collectParentMap<T extends HierarchyRow>(nodes: readonly HierarchyNode<T>[]) {
  const parentOf = new Map<string, string | null>()
  const walk = (list: readonly HierarchyNode<T>[], parent: string | null) => {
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

/**
 * 计算有效的 Tab 入口（恒为可见节点）：
 * 优先上次焦点目标，其次其可见祖先，再次当前可见选中项（含其可见祖先），最后入口节点。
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

/** 收集节点自身及全部后代的 ID（树筛选与「上级」排除集共用） */
export function collectSubtreeIds<T extends HierarchyRow>(rows: readonly T[], id: string) {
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
 * 校验上级：
 * - 合法换父级（含换到根节点）返回 ok
 * - 自身、自身后代返回对应原因（不允许成环）
 * - 不存在的父级返回 missing（拒绝写入）
 */
export function checkParent<T extends HierarchyRow>(
  rows: readonly T[],
  id: string | undefined,
  parentId: string | null,
): ParentCheck {
  if (parentId === null) return 'ok'
  if (!rows.some((row) => row.id === parentId)) return 'missing'
  if (id === undefined) return 'ok'
  if (parentId === id) return 'self'
  return collectSubtreeIds(rows, id).has(parentId) ? 'descendant' : 'ok'
}
