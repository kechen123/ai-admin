import { createDemoStore } from './demoStore'
import { dictionaryItemSeed, dictionaryTypeSeed } from './dictionarySeed'

/** 字典类型 / 字典项共享 Store（管理页与消费查询共用最新数据） */
export const dictionaryTypesStore = createDemoStore('dictionary-types', dictionaryTypeSeed)
export const dictionaryItemsStore = createDemoStore('dictionary-items', dictionaryItemSeed)
