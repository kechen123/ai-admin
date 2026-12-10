import { createDemoStore, dictionaryWriteLock } from '@/mocks/store/demoStore'
import { dictionaryItemSeed, dictionaryTypeSeed } from './dictionarySeed'

/**
 * 字典类型 / 字典项共享 Store（管理页与消费查询共用最新数据）。
 * 类型与项的写入共用字典写入边界：建项与删类型在同一把锁内校验，避免悬空外键。
 */
export const dictionaryTypesStore = createDemoStore('dictionary-types', dictionaryTypeSeed, dictionaryWriteLock)
export const dictionaryItemsStore = createDemoStore('dictionary-items', dictionaryItemSeed, dictionaryWriteLock)
