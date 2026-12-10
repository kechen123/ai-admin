import { describe, expect, it } from 'vitest'
import type { StorageLike } from './sidebarPreference'
import {
  DEFAULT_SIDEBAR_COLLAPSED,
  SIDEBAR_PREFERENCE_KEY,
  readSidebarCollapsed,
  writeSidebarCollapsed,
} from './sidebarPreference'

function createFakeStorage(initial?: Record<string, string>): StorageLike & { data: Map<string, string> } {
  const data = new Map<string, string>(Object.entries(initial ?? {}))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value)
    },
  }
}

function createThrowingStorage(): StorageLike {
  return {
    getItem: () => {
      throw new Error('storage unavailable')
    },
    setItem: () => {
      throw new Error('storage unavailable')
    },
  }
}

describe('readSidebarCollapsed', () => {
  it('无记录时返回默认值（展开）', () => {
    expect(readSidebarCollapsed(createFakeStorage())).toBe(DEFAULT_SIDEBAR_COLLAPSED)
    expect(DEFAULT_SIDEBAR_COLLAPSED).toBe(false)
  })

  it('读取合法的持久化值', () => {
    expect(readSidebarCollapsed(createFakeStorage({ [SIDEBAR_PREFERENCE_KEY]: 'true' }))).toBe(true)
    expect(readSidebarCollapsed(createFakeStorage({ [SIDEBAR_PREFERENCE_KEY]: 'false' }))).toBe(false)
  })

  it('非法存储值回退到默认值', () => {
    for (const badValue of ['yes', '1', 'null', '{"collapsed":true}', '']) {
      const storage = createFakeStorage({ [SIDEBAR_PREFERENCE_KEY]: badValue })
      expect(readSidebarCollapsed(storage)).toBe(DEFAULT_SIDEBAR_COLLAPSED)
    }
  })

  it('存储不可用（读取抛错）时回退到默认值', () => {
    expect(readSidebarCollapsed(createThrowingStorage())).toBe(DEFAULT_SIDEBAR_COLLAPSED)
  })
})

describe('writeSidebarCollapsed', () => {
  it('保存后可读回相同值', () => {
    const storage = createFakeStorage()
    writeSidebarCollapsed(true, storage)
    expect(storage.data.get(SIDEBAR_PREFERENCE_KEY)).toBe('true')
    expect(readSidebarCollapsed(storage)).toBe(true)

    writeSidebarCollapsed(false, storage)
    expect(readSidebarCollapsed(storage)).toBe(false)
  })

  it('使用带命名空间的存储键', () => {
    const storage = createFakeStorage()
    writeSidebarCollapsed(true, storage)
    expect([...storage.data.keys()]).toEqual(['ai-admin:sidebar-collapsed'])
  })

  it('存储不可用（写入抛错）时不抛出异常', () => {
    expect(() => writeSidebarCollapsed(true, createThrowingStorage())).not.toThrow()
  })
})
