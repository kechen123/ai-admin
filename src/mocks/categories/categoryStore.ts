import { createDemoStore } from '@/mocks/store/demoStore'
import { categorySeed } from './categorySeed'

export const categoryStore = createDemoStore('categories', categorySeed)
