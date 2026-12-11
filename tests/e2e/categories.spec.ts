import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { demoLogin, apiFetch } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

async function openDelete(page: Page, name: string) {
  const trigger = page.getByRole('button', { name: `更多操作 ${name}` })
  await trigger.press('Enter')
  await page.getByRole('menuitem', { name: '删除', exact: true }).press('Enter')
  return trigger
}

/** 在页面内延迟命中 match 的 fetch（MSW 请求仍由 Service Worker 处理），用于控制树/列表返回顺序 */
function delayRequests(page: Page, match: string, ms: number) {
  return page.addInitScript(({ match, ms }) => {
    const original = window.fetch.bind(window) as typeof window.fetch
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes(match)) await new Promise((resolve) => setTimeout(resolve, ms))
      return original(input, init)
    }
  }, { match, ms })
}

/**
 * 首个命中 match 的 fetch 返回 503（其后放行），模拟一次性失败、重试后成功；
 * 命中的调用（含合成失败）记录到 window.__interceptedCalls 供断言。
 */
function failFirstRequest(page: Page, match: string) {
  return page.addInitScript((match) => {
    const original = window.fetch.bind(window) as typeof window.fetch
    const calls: string[] = []
    ;(window as unknown as { __interceptedCalls: string[] }).__interceptedCalls = calls
    let failed = false
    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
      if (url.includes(match)) {
        calls.push(url)
        if (!failed) {
          failed = true
          await new Promise((resolve) => setTimeout(resolve, 200))
          return new Response(JSON.stringify({ message: '演示列表请求失败。' }), {
            status: 503,
            headers: { 'Content-Type': 'application/json' },
          })
        }
      }
      return original(input, init)
    }
  }, match)
}

function interceptedCalls(page: Page) {
  return page.evaluate(() => (window as unknown as { __interceptedCalls?: string[] }).__interceptedCalls ?? [])
}

test('分类菜单、标题与双栏骨架', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '分类管理' }).click()
  await expect(page).toHaveTitle('分类管理 · 后台工作台')
  await expect(page.getByRole('heading', { name: '分类管理', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: '分类管理', exact: true })).toHaveCSS('clip-path', 'inset(50%)')
  const panel = page.getByRole('region', { name: '分类树面板' })
  const list = page.getByRole('region', { name: '分类列表' })
  await expect(page.getByRole('tree', { name: '分类树' })).toBeVisible()
  await expect(panel).toBeVisible()
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(page.getByRole('button', { name: '新增分类' })).toBeVisible()
})

test('树展开折叠与节点筛选联动，重置保留节点条件', async ({ page }) => {
  await page.goto('/categories')
  const panel = page.getByRole('region', { name: '分类树面板' })
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  const filters = page.getByRole('form', { name: '分类筛选' })
  await expect(list.getByText('共 33 个分类')).toBeVisible()

  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await panel.getByRole('button', { name: '展开 书写工具' }).click()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toBeVisible()
  await panel.getByRole('button', { name: '折叠 书写工具' }).click()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await panel.getByRole('button', { name: '折叠 办公文具' }).click()
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toHaveCount(0)
  await panel.getByRole('button', { name: '展开 办公文具' }).click()
  await expect(tree.getByRole('treeitem', { name: '办公文具' })).toHaveAttribute('aria-expanded', 'true')

  await list.getByRole('button', { name: '第 2 页' }).click()
  await expect(page).toHaveURL(/page=2/)
  await tree.getByRole('treeitem', { name: '书写工具' }).click()
  await expect(page).toHaveURL(/nodeId=category-5/)
  await expect(page).not.toHaveURL(/page=/)
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toHaveAttribute('aria-selected', 'true')
  await expect(list.getByText('共 4 个分类')).toBeVisible()

  const keyword = filters.getByRole('textbox', { name: '分类名称或编码' })
  await keyword.fill('笔')
  await filters.getByRole('button', { name: '筛选', exact: true }).click()
  await filters.getByRole('combobox', { name: '分类状态' }).click()
  await page.getByRole('option', { name: '停用' }).click()
  await filters.getByRole('button', { name: '应用筛选' }).click()
  await expect(list.getByText('共 1 个分类')).toBeVisible()
  await expect(list.getByRole('row', { name: /铅笔/ })).toBeVisible()

  await filters.getByRole('button', { name: '重置筛选' }).click()
  await expect(keyword).toHaveValue('')
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await expect(page).toHaveURL(/nodeId=category-5/)
  await expect(page).not.toHaveURL(/status=/)

  await tree.getByRole('treeitem', { name: '全部分类' }).click()
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(page).not.toHaveURL(/nodeId=/)

  // 右侧筛选回到第一页
  await list.getByRole('button', { name: '第 2 页' }).click()
  await expect(page).toHaveURL(/page=2/)
  await keyword.fill('笔')
  await keyword.press('Enter')
  await expect(list.getByText('共 5 个分类')).toBeVisible()
  await expect(page).not.toHaveURL(/page=/)
})

test('树支持键盘移动、展开与选中', async ({ page }) => {
  await page.goto('/categories')
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  await tree.getByRole('treeitem', { name: '全部分类' }).click()
  await page.keyboard.press('ArrowDown')
  await expect(tree.getByRole('treeitem', { name: '办公文具' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(list.getByText('共 11 个分类')).toBeVisible()
  await page.keyboard.press('ArrowRight')
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('button', { name: '折叠 书写工具' })).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toBeFocused()
  await page.keyboard.press(' ')
  await expect(list.getByText('共 1 个分类')).toBeVisible()
})

test('新增与编辑分类：校验、换父级与刷新持久化', async ({ page }) => {
  await page.goto('/categories')
  const list = page.getByRole('region', { name: '分类列表' })
  await page.getByRole('button', { name: '新增分类' }).click()
  const create = page.getByRole('dialog', { name: '新增分类' })
  const name = create.getByRole('textbox', { name: '分类名称*' })
  const code = create.getByRole('textbox', { name: '分类编码*' })
  const sort = create.getByRole('textbox', { name: '排序值*' })
  await expect(name).toBeFocused()

  await name.fill('  测试分类  ')
  await code.fill(' QA-TEST ')
  for (const value of ['', '1.5', '1e3', '9007199254740992']) {
    await sort.fill(value)
    await create.getByRole('button', { name: '新增分类' }).click()
    await expect(create.getByText('请输入安全范围内的整数排序值。')).toBeVisible()
  }
  await sort.fill('15')
  await create.getByRole('combobox', { name: '上级分类' }).click()
  await page.getByRole('option', { name: '数码配件' }).click()
  await create.getByRole('button', { name: '新增分类' }).click()
  await expect(create).toBeHidden()
  await expect(page.getByText('已新增分类')).toBeVisible()
  const created = list.getByRole('row', { name: /测试分类/ })
  await expect(created.getByText('数码配件')).toBeVisible()
  await expect(created.getByText('QA-TEST')).toBeVisible()
  await expect(page.getByRole('tree', { name: '分类树' }).getByRole('treeitem', { name: '测试分类' })).toBeVisible()

  await page.reload()
  await expect(list.getByRole('row', { name: /测试分类/ })).toBeVisible()
  // 选中待换父级的节点，并手动折叠目标分支
  const tree = page.getByRole('tree', { name: '分类树' })
  await tree.getByRole('treeitem', { name: '测试分类' }).click()
  await expect(page).toHaveURL(/nodeId=/)
  await page.getByRole('button', { name: '折叠 家居日用' }).click()
  await expect(tree.getByRole('treeitem', { name: '收纳整理' })).toHaveCount(0)

  await page.getByRole('button', { name: '编辑 测试分类' }).click()
  const edit = page.getByRole('dialog', { name: '编辑分类' })
  await expect(edit.getByRole('textbox', { name: '分类名称*' })).toHaveValue('测试分类')
  await expect(edit.getByRole('textbox', { name: '分类编码*' })).toHaveValue('QA-TEST')
  await edit.getByRole('textbox', { name: '分类名称*' }).fill('测试分类（改）')
  await edit.getByRole('combobox', { name: '上级分类' }).click()
  await page.getByRole('option', { name: '家居日用' }).click()
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await expect(page.getByText('已保存分类修改')).toBeVisible()
  await expect(list.getByRole('row', { name: /测试分类（改）/ }).getByText('家居日用')).toBeVisible()
  // 换父级后展开新祖先，选中状态保持
  await expect(tree.getByRole('treeitem', { name: '测试分类（改）' })).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '测试分类（改）' })).toHaveAttribute('aria-selected', 'true')
})

test('重复编码被拒且保留输入，修改自身编码不冲突', async ({ page }) => {
  await page.goto('/categories')
  await page.getByRole('button', { name: '新增分类' }).click()
  const create = page.getByRole('dialog', { name: '新增分类' })
  const name = create.getByRole('textbox', { name: '分类名称*' })
  await name.fill('重复编码')
  await create.getByRole('textbox', { name: '分类编码*' }).fill('PENCIL')
  await create.getByRole('textbox', { name: '排序值*' }).fill('5')
  const duplicate = page.waitForResponse((response) =>
    new URL(response.url()).pathname === '/api/demo/categories' && response.request().method() === 'POST')
  await create.getByRole('button', { name: '新增分类' }).click()
  expect((await duplicate).status()).toBe(409)
  await expect(create.getByText('该编码已被其他分类使用。')).toBeVisible()
  await expect(name).toHaveValue('重复编码')
  await page.keyboard.press('Escape')
  const discard = page.getByRole('dialog', { name: '放弃未保存的修改？' })
  await discard.getByRole('button', { name: '放弃修改' }).click()
  await expect(create).toBeHidden()

  const filters = page.getByRole('form', { name: '分类筛选' })
  const keyword = filters.getByRole('textbox', { name: '分类名称或编码' })
  await keyword.fill('铅笔')
  await keyword.press('Enter')
  await page.getByRole('button', { name: '编辑 铅笔' }).click()
  const edit = page.getByRole('dialog', { name: '编辑分类' })
  await edit.getByRole('textbox', { name: '分类编码*' }).fill('PENCIL')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await expect(page.getByText('已保存分类修改')).toBeVisible()
})

test('上级选项排除自身及后代，直接 PATCH 非法上级被拒绝', async ({ page }) => {
  await page.goto('/categories')
  await page.getByRole('button', { name: '编辑 书写工具' }).click()
  const edit = page.getByRole('dialog', { name: '编辑分类' })
  await edit.getByRole('combobox', { name: '上级分类' }).click()
  await expect(page.getByRole('option', { name: '无上级分类' })).toBeVisible()
  await expect(page.getByRole('option', { name: '办公文具' })).toBeVisible()
  await expect(page.getByRole('option', { name: '书写工具' })).toHaveCount(0)
  await expect(page.getByRole('option', { name: '中性笔' })).toHaveCount(0)
  await expect(page.getByRole('option', { name: '铅笔' })).toHaveCount(0)
  await expect(page.getByRole('option', { name: '马克笔' })).toHaveCount(0)
  await edit.getByRole('button', { name: '取消' }).click()
  await expect(edit).toBeHidden()

  const attempt = await page.evaluate(async () => {
    const token = window.sessionStorage.getItem('ai-admin:demo-session')
    const patch = async (body: Record<string, unknown>): Promise<{ status: number; field?: string; message?: string }> => {
      const response = await fetch('/api/demo/categories/category-5', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...(token ? { 'X-Demo-Session': token } : {}) },
        body: JSON.stringify(body),
      })
      return { status: response.status, ...(await response.json()) as { field?: string; message?: string } }
    }
    return {
      self: await patch({ parentId: 'category-5' }),
      descendant: await patch({ parentId: 'category-14' }),
      missing: await patch({ parentId: 'nope' }),
      float: await patch({ sortOrder: 1.5 }),
      text: await patch({ sortOrder: '12' }),
    }
  })
  expect(attempt.self.status).toBe(400)
  expect(attempt.self.field).toBe('parentId')
  expect(attempt.descendant.status).toBe(400)
  expect(attempt.missing.status).toBe(400)
  expect(attempt.missing.message).toBe('上级分类不存在。')
  expect(attempt.float.status).toBe(400)
  expect(attempt.float.field).toBe('sortOrder')
  expect(attempt.text.status).toBe(400)

  const stored = await page.evaluate(async () => {
    const token = window.sessionStorage.getItem('ai-admin:demo-session')
    const response = await fetch('/api/demo/categories/tree', {
      ...(token ? { headers: { 'X-Demo-Session': token } } : {}),
    })
    return (await response.json()) as { categories: { id: string; parentId: string | null; sortOrder: number }[] }
  })
  const node = stored.categories.find((category) => category.id === 'category-5')
  expect(node?.parentId).toBe('category-1')
  expect(node?.sortOrder).toBe(10)
})

test('删除先确认可取消，叶节点删除修正失效选中', async ({ page }) => {
  await page.goto('/categories')
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  await page.getByRole('button', { name: '展开 清洁用品' }).click()
  await tree.getByRole('treeitem', { name: '抹布' }).click()
  await expect(list.getByText('共 1 个分类')).toBeVisible()
  const trigger = await openDelete(page, '抹布')
  const dialog = page.getByRole('dialog', { name: '删除分类' })
  await expect(dialog.getByText(/抹布/)).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
  await expect(trigger).toBeFocused()
  await openDelete(page, '抹布')
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('已删除分类')).toBeVisible()
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(list.getByText('共 32 个分类')).toBeVisible()
})

test('父节点删除被阻止，删除失败保留确认框并显示原因', async ({ page }) => {
  await page.goto('/categories')
  const filters = page.getByRole('form', { name: '分类筛选' })
  const keyword = filters.getByRole('textbox', { name: '分类名称或编码' })

  await keyword.fill('清洁用品')
  await keyword.press('Enter')
  const removeParent = await openDelete(page, '清洁用品')
  const blocked = page.getByRole('dialog', { name: '删除分类' })
  await blocked.getByRole('button', { name: '删除' }).click()
  await expect(blocked.getByText('该分类仍有子分类，请先移除或调整子分类。')).toBeVisible()
  await expect(blocked).toBeVisible()
  await blocked.getByRole('button', { name: '取消' }).click()
  await expect(blocked).toBeHidden()
  await expect(removeParent).toBeFocused()

  await keyword.fill('中性笔')
  await keyword.press('Enter')
  await openDelete(page, '中性笔')
  const dialog = page.getByRole('dialog', { name: '删除分类' })
  expect((await apiFetch(page, '/api/demo/categories/category-14', { method: 'DELETE' })).status).toBe(200)
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(dialog.getByText('该分类已不存在。')).toBeVisible()
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: '取消' }).click()
  await expect(dialog).toBeHidden()
})

test('刷新、后退和直接访问时恢复分类树选中并展开祖先', async ({ page }) => {
  await page.goto('/categories')
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  await tree.getByRole('treeitem', { name: '书写工具' }).click()
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await page.reload()
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toHaveAttribute('aria-selected', 'true')
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await tree.getByRole('treeitem', { name: '全部分类' }).click()
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await page.goBack()
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toHaveAttribute('aria-selected', 'true')

  await page.goto('/categories?nodeId=category-14')
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveAttribute('aria-selected', 'true')
  await expect(list.getByText('共 1 个分类')).toBeVisible()
})

test('失效节点回退与超界页码修正互不覆盖', async ({ page }) => {
  const list = page.getByRole('region', { name: '分类列表' })
  await page.goto('/categories?nodeId=nope&keyword=%E7%AC%94&page=2&pageSize=20')
  await expect(list.getByText('共 5 个分类')).toBeVisible()
  await expect(page).toHaveURL(/keyword=%E7%AC%94&pageSize=20/)
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page).not.toHaveURL(/page=/)

  await page.goto('/categories?nodeId=category-5&page=99&pageSize=20')
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await expect(page).toHaveURL(/nodeId=category-5/)
  await expect(page).not.toHaveURL(/page=/)
})

test('无效 nodeId 回退（列表先返回）：不提前收紧页码，一次 replace 写回', async ({ page }) => {
  await page.addInitScript(() => {
    const fetchOriginal = window.fetch.bind(window)
    const treeReady = new Promise<void>((resolve) => {
      window.addEventListener('release-category-tree', () => resolve(), { once: true })
    })
    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : input
      if (new URL(url, window.location.href).pathname === '/api/demo/categories/tree') await treeReady
      return fetchOriginal(input, init)
    }
  })
  await page.goto('/users')
  await page.goto('/categories?nodeId=nope&page=2&pageSize=20&foo=bar')
  const list = page.getByRole('region', { name: '分类列表' })
  // 列表先返回（失效节点的空结果）：不得提前清理 nodeId 或收紧页码
  await expect(list.getByText('未找到符合条件的分类')).toBeVisible()
  await expect(page).toHaveURL(/nodeId=nope/)
  await expect(page).toHaveURL(/page=2&/)
  // 树确认无效后一次写回：清理 nodeId、保留对全部分类仍有效的第 2 页与其他参数
  await page.evaluate(() => window.dispatchEvent(new Event('release-category-tree')))
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page).toHaveURL(/\/categories\?page=2&pageSize=20&foo=bar$/)
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(list.getByRole('row')).toHaveCount(14)
  // replace：后退离开页面，而不是回到修正前的 URL
  await page.goBack()
  await expect(page).toHaveURL(/\/users/)
})

test('无效 nodeId 回退（树先返回）：超界页码按全部分类结果校正', async ({ page }) => {
  await delayRequests(page, 'nodeId=nope', 1200)
  await page.goto('/categories?nodeId=nope&page=99&pageSize=20&foo=bar')
  const list = page.getByRole('region', { name: '分类列表' })
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page).toHaveURL(/\/categories\?page=2&pageSize=20&foo=bar$/)
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(list.getByRole('row')).toHaveCount(14)
  // 迟到的失效节点结果不得写回页码
  await page.waitForTimeout(1600)
  await expect(page).toHaveURL(/\/categories\?page=2&pageSize=20&foo=bar$/)
})

test('无效 nodeId 回退：非法 status 归一化为全部状态，保留有效页码与无关参数', async ({ page }) => {
  await delayRequests(page, '/api/demo/categories/tree', 800)
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/demo/categories?')) requests.push(request.url())
  })
  await page.goto('/users')
  await page.goto('/categories?nodeId=nope&page=2&pageSize=20&status=bogus')
  const list = page.getByRole('region', { name: '分类列表' })
  // 失效节点的旧列表先返回空结果，URL 保持不动
  await expect(list.getByText('未找到符合条件的分类')).toBeVisible()
  await expect(page).toHaveURL(/\/categories\?nodeId=nope&page=2&pageSize=20&status=bogus$/)
  // 回退请求进入列表查询：status 归一化为全部状态，得到 33 条的第 2 页
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(list.getByRole('row')).toHaveCount(14)
  expect(requests.some((url) => url.includes('nodeId=all') && url.includes('status=all') && url.includes('page=2&'))).toBe(true)
  // 一次 replace：清除 nodeId，保留有效页码、每页条数与无关参数
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page).toHaveURL(/\/categories\?page=2&pageSize=20&status=bogus$/)
  // replace 后同一查询条件不重复发请求
  await page.waitForTimeout(800)
  expect(requests.filter((url) => url.includes('nodeId=all'))).toHaveLength(1)
  // replace 写入历史：后退离开页面而不是回到修正前 URL
  await page.goBack()
  await expect(page).toHaveURL(/\/users/)
})

test('回退查询失败保留 URL，「重试」按有效条件重发后成功', async ({ page }) => {
  await delayRequests(page, '/api/demo/categories/tree', 800)
  await failFirstRequest(page, 'nodeId=all')
  await page.goto('/users')
  await page.goto('/categories?nodeId=nope&page=2&pageSize=20')
  const list = page.getByRole('region', { name: '分类列表' })
  // 旧节点列表返回空结果
  await expect(list.getByText('未找到符合条件的分类')).toBeVisible()
  await expect(page).toHaveURL(/\/categories\?nodeId=nope&page=2&pageSize=20$/)
  // 首次全部分类请求 503：列表显示错误态，URL 原样保留
  await expect(list.getByRole('alert')).toHaveText('分类列表加载失败。')
  await expect(page).toHaveURL(/\/categories\?nodeId=nope&page=2&pageSize=20$/)
  expect(await interceptedCalls(page)).toHaveLength(1)
  // 「重试」重发该回退请求，参数为有效条件（全部分类 + 原页码）
  await list.getByRole('button', { name: '重试' }).click()
  await expect(list.getByText('共 33 个分类')).toBeVisible()
  await expect(list.getByRole('row')).toHaveCount(14)
  const fallbacks = await interceptedCalls(page)
  expect(fallbacks).toHaveLength(2)
  expect(fallbacks[1]).toContain('nodeId=all')
  expect(fallbacks[1]).toContain('page=2&')
  expect(fallbacks[1]).toContain('pageSize=20')
  // 成功后一次 replace 清理 nodeId 并保留有效页码
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page).toHaveURL(/\/categories\?page=2&pageSize=20$/)
  // replace 后不重复发请求，历史可后退离开
  await page.waitForTimeout(800)
  expect(await interceptedCalls(page)).toHaveLength(2)
  await page.goBack()
  await expect(page).toHaveURL(/\/users/)
})

test('搜索字面值 all 保留为关键字', async ({ page }) => {
  await page.goto('/categories')
  const filters = page.getByRole('form', { name: '分类筛选' })
  const keyword = filters.getByRole('textbox', { name: '分类名称或编码' })
  await keyword.fill('all')
  await keyword.press('Enter')
  await expect(page).toHaveURL(/keyword=all/)
  await expect(page.getByRole('region', { name: '分类列表' }).getByText('未找到符合条件的分类')).toBeVisible()
})

test('选中深层节点后折叠祖先保持折叠，列表条件不变', async ({ page }) => {
  await page.goto('/categories')
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  await page.getByRole('button', { name: '展开 书写工具' }).click()
  await tree.getByRole('treeitem', { name: '中性笔' }).click()
  await expect(page).toHaveURL(/nodeId=category-14/)
  await expect(list.getByText('共 1 个分类')).toBeVisible()

  // 鼠标折叠祖先，后续渲染保持折叠，列表选中条件不变
  await page.getByRole('button', { name: '折叠 书写工具' }).click()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await expect(page).toHaveURL(/nodeId=category-14/)
  await expect(list.getByText('共 1 个分类')).toBeVisible()

  // 键盘折叠祖先（ArrowLeft 走到父级再折叠），同样保持折叠
  await page.getByRole('button', { name: '展开 书写工具' }).click()
  await tree.getByRole('treeitem', { name: '中性笔' }).click()
  await page.keyboard.press('ArrowLeft')
  await expect(tree.getByRole('treeitem', { name: '书写工具' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('button', { name: '展开 书写工具' })).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.setViewportSize({ width: 1440, height: 900 })
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
  await expect(page).toHaveURL(/nodeId=category-14/)
  await expect(list.getByText('共 1 个分类')).toBeVisible()
})

test('删除选中的叶节点后可经 Tab 重新进入树并用方向键操作', async ({ page }) => {
  await page.goto('/categories')
  const tree = page.getByRole('tree', { name: '分类树' })
  const list = page.getByRole('region', { name: '分类列表' })
  await page.getByRole('button', { name: '展开 书写工具' }).click()
  await tree.getByRole('treeitem', { name: '中性笔' }).click()
  await expect(list.getByText('共 1 个分类')).toBeVisible()
  await openDelete(page, '中性笔')
  await page.getByRole('dialog', { name: '删除分类' }).getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除分类')).toBeVisible()
  await expect(list.getByText('共 32 个分类')).toBeVisible()
  await expect(page).not.toHaveURL(/nodeId=/)

  await page.getByRole('main').focus()
  await page.keyboard.press('Tab')
  await expect(tree.getByRole('treeitem', { name: '全部分类' })).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(tree.getByRole('treeitem', { name: '办公文具' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/nodeId=category-1/)
  await expect(list.getByText('共 10 个分类')).toBeVisible()
})

test('窄屏分类范围可折叠，切换与清除范围保留列表关键词', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/categories?nodeId=category-5&keyword=%E7%AC%94')
  const range = page.getByRole('button', { name: '选择分类范围' })
  const tree = page.getByRole('tree', { name: '分类树' })
  await expect(range).toContainText('书写工具')
  await expect(range).toHaveAttribute('aria-expanded', 'false')
  await expect(tree).toBeHidden()
  await range.press('Enter')
  const selected = tree.getByRole('treeitem', { name: '书写工具' })
  await expect(selected).toBeFocused()
  await selected.press('Escape')
  await expect(range).toBeFocused()
  await expect(tree).toBeHidden()
  await range.press('Enter')
  await tree.getByRole('treeitem', { name: '办公文具' }).press('Enter')
  await expect(range).toContainText('办公文具')
  await expect(range).toBeFocused()
  await expect(page).toHaveURL(/nodeId=category-1&keyword=/)
  await page.getByRole('button', { name: '清除分类范围' }).press('Enter')
  await expect(range).toContainText('全部分类')
  await expect(range).toBeFocused()
  await expect(page).not.toHaveURL(/nodeId=/)
  await expect(page.getByRole('textbox', { name: '分类名称或编码' })).toHaveValue('笔')
})

test('列表失败时树仍可用，列表重试只发起列表请求', async ({ page }) => {
  await page.goto('/categories?nodeId=category-5&scenario=error')
  const list = page.getByRole('region', { name: '分类列表' })
  await expect(list.getByRole('alert')).toHaveText('分类列表加载失败。')
  await expect(page.getByRole('tree', { name: '分类树' }).getByRole('treeitem', { name: '书写工具' })).toBeVisible()

  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/demo/categories')) requests.push(request.url())
  })
  await list.getByRole('button', { name: '重试' }).click()
  await expect(list.getByRole('alert')).toBeVisible()
  expect(requests.length).toBeGreaterThan(0)
  expect(requests.some((url) => url.includes('/tree'))).toBe(false)

  // 树仍可交互
  await page.getByRole('tree', { name: '分类树' }).getByRole('treeitem', { name: '全部分类' }).click()
  await expect(page).not.toHaveURL(/nodeId=/)
})

test('树失败时列表仍可用并保留 nodeId，树重试只发起树请求', async ({ page }) => {
  await page.goto('/categories?nodeId=category-5&treeScenario=error')
  const panel = page.getByRole('region', { name: '分类树面板' })
  const list = page.getByRole('region', { name: '分类列表' })
  await expect(panel.getByRole('alert')).toHaveText('分类树加载失败。')
  await expect(list.getByText('共 4 个分类')).toBeVisible()
  await expect(page).toHaveURL(/nodeId=category-5/)

  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().includes('/api/demo/categories')) requests.push(request.url())
  })
  await panel.getByRole('button', { name: '重试' }).click()
  await expect(panel.getByRole('alert')).toBeVisible()
  expect(requests.length).toBeGreaterThan(0)
  expect(requests.every((url) => url.includes('/tree'))).toBe(true)
})

test('列表空态独立于树，树保持全量数据', async ({ page }) => {
  await page.goto('/categories?scenario=empty')
  const list = page.getByRole('region', { name: '分类列表' })
  await expect(list.getByText('暂无分类', { exact: true })).toBeVisible()
  const tree = page.getByRole('tree', { name: '分类树' })
  await expect(tree.getByRole('treeitem', { name: '办公文具' })).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '中性笔' })).toHaveCount(0)
})

for (const width of [1280, 1440, 1920]) {
  test(`分类页布局与抽屉适配 ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const capture = process.env.PHASE3_SCREENSHOTS === '1'
    if (capture) await mkdir('screenshots/phase3', { recursive: true })
    await page.goto('/categories')
    const list = page.getByRole('region', { name: '分类列表' })
    await expect(list.getByText('共 33 个分类')).toBeVisible()
    await expect(page.getByRole('tree', { name: '分类树' })).toBeVisible()

    const contentOverflow = await page.locator('.admin-content').evaluate(
      (element) => element.scrollWidth - element.clientWidth)
    expect(contentOverflow).toBeLessThanOrEqual(1)
    const panelBox = await page.locator('.cat-tree-panel').boundingBox()
    const mainBox = await page.locator('.categories-main').boundingBox()
    expect(mainBox!.width).toBeGreaterThan(panelBox!.width)

    const scroll = list.locator('.directory-table__scroll')
    const tableOverflow = await scroll.evaluate((element) => element.scrollWidth - element.clientWidth)
    expect(tableOverflow).toBeLessThanOrEqual(1)
    if (capture) await page.screenshot({ path: `screenshots/phase3/categories-list-${width}.png`, animations: 'disabled' })

    // 在当前布局直接使用行操作。
    const editRow = list.getByRole('button', { name: '编辑 办公文具' })
    await expect(editRow).toBeVisible()
    const editBox = await editRow.boundingBox()
    const scrollBox = await scroll.boundingBox()
    expect(editBox!.x).toBeGreaterThanOrEqual(scrollBox!.x - 1)
    expect(editBox!.x + editBox!.width).toBeLessThanOrEqual(scrollBox!.x + scrollBox!.width + 1)
    await editRow.click()
    const editor = page.getByRole('dialog', { name: '编辑分类' })
    await expect(editor).toBeVisible()
    await editor.getByRole('button', { name: '取消' }).click()
    await expect(editor).toBeHidden()

    if (capture && width === 1440) {
      await page.getByRole('button', { name: '新增分类' }).click()
      const create = page.getByRole('dialog', { name: '新增分类' })
      await expect(create.getByRole('textbox').first()).toBeFocused()
      await page.screenshot({ path: 'screenshots/phase3/categories-create.png', animations: 'disabled' })
      await create.getByRole('button', { name: '取消' }).click()
      await expect(create).toBeHidden()
      await page.getByRole('button', { name: '编辑 办公文具' }).click()
      const edit = page.getByRole('dialog', { name: '编辑分类' })
      await expect(edit.getByRole('textbox').first()).toHaveValue('办公文具')
      await page.screenshot({ path: 'screenshots/phase3/categories-edit.png', animations: 'disabled' })
    }
  })
}
