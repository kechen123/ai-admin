import { readChoiceParam } from '@/shared/query/listQuery'
import type { ListQuery } from '@/shared/query/listQuery'
import type { DirectoryConditions, DirectorySelectFilter } from '@/shared/directory/directoryQuery'

export const productsUrl = '/api/demo/products'
export const productDetailKey = ['demo-product-detail']
export const productPrice = new Intl.NumberFormat('zh-CN', { style: 'currency', currency: 'CNY' })
export const productCategories = ['办公文具', '数码配件', '家居日用', '餐厨用品', '出行收纳', '桌面家具'] as const
export const productStatusLabels = { listed: '上架', unlisted: '下架' } as const
export const productChannelLabels = { online: '线上商城', store: '线下门店', wholesale: '企业采购' } as const
export const productDeliveryLabels = { shipping: '快递配送', pickup: '门店自提' } as const
export const productTagLimit = 6
export const productTagLength = 16
export const lowStockThreshold = 10

/** 商品分类下拉筛选：字段名、标签、选项和默认值都由商品模块提供，共享筛选栏只负责渲染 */
export const productCategorySelect: DirectorySelectFilter<'category'> = {
  param: 'category',
  label: '商品分类',
  allLabel: '全部分类',
  defaultValue: 'all',
  options: productCategories.map((value) => ({ value, label: value })),
}

/** 商品列表的额外 URL 条件 */
export const productConditions: DirectoryConditions<{ category: string }> = {
  defaults: { category: 'all' },
  parse: (params) => ({ category: readChoiceParam(params, 'category', ['all', ...productCategories], 'all') }),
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
  category: (typeof productCategories)[number]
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
  updatedAt: string
}

export function matchesProductFilters(product: ManagedProduct, filters: Pick<ListQuery, 'keyword' | 'status'> & { category: string }) {
  const keyword = filters.keyword.toLowerCase()
  return (filters.status === 'all' || product.status === filters.status) &&
    (filters.category === 'all' || product.category === filters.category) &&
    (product.name.toLowerCase().includes(keyword) || product.sku.toLowerCase().includes(keyword))
}
