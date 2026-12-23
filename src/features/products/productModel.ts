import { readStringParam } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'
import type { DirectoryConditions, DirectorySelectFilter } from '@/shared/directory/directoryQuery'
import { flattenTree, getCategoryTrail } from '@/features/categories/categoryHierarchy'
import type { CategoryNode } from '@/features/categories/categoryHierarchy'
import type { ManagedCategory } from '@/features/categories/categoryModel'

export const productsUrl = '/api/demo/products'
export const productDetailKey = ['demo-product-detail']
export const productPrice = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' })
export const productCategories = ['办公文具', '数码配件', '家居日用', '餐厨用品', '出行收纳', '桌面家具'] as const
/** 已保存的分类名与原有分类节点的对应关系，分类改名后仍用同一 ID。 */
export const legacyProductCategoryIds: ReadonlyMap<string, string> = new Map([
  ['办公文具', 'category-1'], ['数码配件', 'category-2'], ['家居日用', 'category-3'], ['餐厨用品', 'category-4'],
])
const legacyCategoryNamesById = new Map([...legacyProductCategoryIds].map(([name, id]) => [id, name]))
export const productStatusLabels = { listed: '上架', unlisted: '下架' } as const
export const productChannelLabels = { online: '线上商城', store: '线下门店', wholesale: '企业采购' } as const
export const productDeliveryLabels = { shipping: '快递配送', pickup: '门店自提' } as const
export const productTagLimit = 6
export const productTagLength = 16
export const lowStockThreshold = 10

export function productCategoryLabel(trail: readonly Pick<ManagedCategory, 'name'>[]) {
  return trail.map((category) => category.name).join(' / ')
}

export function createProductCategorySelect(tree: readonly CategoryNode[]): DirectorySelectFilter<'category'> {
  const nodes = flattenTree(tree)
  const byId = new Map(nodes.map((category) => [category.id, category]))
  const options = nodes.map(({ id }) => ({
    value: legacyCategoryNamesById.get(id) ?? id,
    label: productCategoryLabel(getCategoryTrail(byId, id)),
  }))
  const values = new Set(options.map(({ value }) => value))
  for (const name of productCategories) {
    if (!values.has(name)) options.push({ value: name, label: name })
  }
  return { param: 'category', label: '商品分类', allLabel: '全部分类', defaultValue: 'all', options }
}

/** 商品列表的额外 URL 条件 */
export const productConditions: DirectoryConditions<{ category: string }> = {
  defaults: { category: 'all' },
  parse: (params) => ({ category: readStringParam(params, 'category', 'all') }),
}

export function validPrice(value: string) {
  return /^\d+(\.\d{1,2})?$/.test(value) && Number(value) <= Number.MAX_SAFE_INTEGER / 100
}

export function validStock(value: string) {
  return /^\d+$/.test(value) && Number.isSafeInteger(Number(value))
}

export function validProductTags(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= productTagLimit && new Set(value).size === value.length &&
    value.every((tag) => typeof tag === 'string' && tag === tag.trim() && tag.length > 0 && tag.length <= productTagLength)
}

export interface ProductFields {
  name: string
  sku: string
  /** 新增和改分类时传节点 ID，编辑其他字段可省略。 */
  categoryId?: string
  price: number
  stock: number
  status: keyof typeof productStatusLabels
  notes: string
  coverImage?: string
  restockDate?: string
  delivery?: keyof typeof productDeliveryLabels
  salesChannels?: (keyof typeof productChannelLabels)[]
  featured?: boolean
  tags?: string[]
}

export interface ManagedProduct extends ProductFields {
  id: string
  /** 已保存名称，用于既有数据和已删除分类的回显。 */
  category: string
  categoryTrail?: Pick<ManagedCategory, 'id' | 'name'>[]
  updatedAt: string
}

export function matchesProductFilters(product: ManagedProduct, filters: Pick<ListQuery, 'keyword' | 'status'> & { category: string }) {
  const keyword = filters.keyword.toLowerCase()
  const categoryId = legacyProductCategoryIds.get(filters.category) ?? filters.category
  return (filters.status === 'all' || product.status === filters.status) &&
    (filters.category === 'all' || product.categoryId === categoryId ||
      product.categoryTrail?.some((category) => category.id === categoryId) ||
      (!product.categoryId && product.category === filters.category)) &&
    (product.name.toLowerCase().includes(keyword) || product.sku.toLowerCase().includes(keyword))
}
