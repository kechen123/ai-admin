import type { ManagedDictionaryItem, ManagedDictionaryType } from '@/features/system/dictionaries/dictionaryModel'

/** 字典类型种子：内置「用户状态」示例（业务枚举仍保留在代码中，此处为演示数据） */
export const dictionaryTypeSeed: ManagedDictionaryType[] = [
  {
    id: 'dict-user-status',
    name: '用户状态',
    code: 'user-status',
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dict-product-status',
    name: '商品状态',
    code: 'product-status',
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
]

export const dictionaryItemSeed: ManagedDictionaryItem[] = [
  {
    id: 'dict-item-user-active',
    typeId: 'dict-user-status',
    code: 'active',
    name: '启用',
    value: 'active',
    sortOrder: 10,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dict-item-user-inactive',
    typeId: 'dict-user-status',
    code: 'inactive',
    name: '停用',
    value: 'inactive',
    sortOrder: 20,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dict-item-product-listed',
    typeId: 'dict-product-status',
    code: 'listed',
    name: '上架',
    value: 'listed',
    sortOrder: 10,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
  {
    id: 'dict-item-product-unlisted',
    typeId: 'dict-product-status',
    code: 'unlisted',
    name: '下架',
    value: 'unlisted',
    sortOrder: 20,
    status: 'active',
    updatedAt: '2026-11-15T09:00:00.000Z',
  },
]
