import { mkdir } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

for (const { path, api, entity, initialCount, firstName } of [
  { path: '/users', api: '/api/demo/users', entity: '用户', initialCount: '共 26 位用户', firstName: '林知远' },
  { path: '/products', api: '/api/demo/products', entity: '商品', initialCount: '共 36 件商品', firstName: '燕麦色桌面收纳盒' },
]) {
  test(`${entity}列表支持失败重试、空态和超出范围的页码`, async ({ page }) => {
    await page.goto(`${path}?scenario=error`)
    const list = page.getByRole('region', { name: `${entity}列表` })
    await expect(list.getByRole('alert')).toHaveText(`${entity}列表加载失败。`)
    const retry = page.waitForResponse((response) => new URL(response.url()).pathname === api)
    await list.getByRole('button', { name: '重试' }).click()
    expect((await retry).status()).toBe(503)
    await expect(list.getByRole('alert')).toBeVisible()

    await page.goto(`${path}?scenario=empty`)
    await expect(list).toHaveAttribute('aria-busy', 'false')
    await expect(list.getByText(`暂无${entity}`, { exact: true })).toBeVisible()
    await page.goto(`${path}?page=99&pageSize=20`)
    await expect(page).toHaveURL(/page=2&pageSize=20/)
    await expect(list.getByText(initialCount)).toBeVisible()
    await expect(list.getByRole('button', { name: '下一页' })).toBeDisabled()
  })

  test(`${entity}数据刷新后保留，恢复操作会还原初始数据`, async ({ page }) => {
    await page.goto(path)
    const entry = page.getByRole('button', { name: `更多操作 ${firstName}` })
    await entry.click()
    await page.getByRole('menuitem', { name: '删除', exact: true }).click()
    await page.getByRole('dialog', { name: `删除${entity}` }).getByRole('button', { name: '删除' }).click()
    await expect(page.getByText(`已删除${entity}`, { exact: true })).toBeVisible()
    await page.reload()
    const list = page.getByRole('region', { name: `${entity}列表` })
    await expect(list.getByRole('row')).toHaveCount(11)
    await expect(entry).toHaveCount(0)

    await page.getByRole('button', { name: `更多${entity}操作` }).press('Enter')
    await page.getByRole('menuitem', { name: '恢复演示数据' }).click()
    await page.getByRole('dialog', { name: `恢复${entity}演示数据` }).getByRole('button', { name: '恢复' }).click()
    await expect(list.getByText(initialCount)).toBeVisible()
    await page.reload()
    await expect(entry).toBeVisible()
  })
}

test('商品排序由 Mock 在分页前执行', async ({ page }) => {
  await page.goto('/products')
  const list = page.getByRole('region', { name: '商品列表' })
  await list.getByRole('combobox', { name: '商品排序' }).click()
  await page.getByRole('option', { name: /库存从低到高$/ }).click()
  await expect(list.getByText('共 36 件商品')).toBeVisible()
  await expect(list.getByRole('row').nth(1)).toContainText('缺货')
  await expect(list.getByRole('row').nth(4)).toContainText('缺货')
  await list.getByRole('button', { name: '第 2 页' }).click()
  await expect(list).toHaveAttribute('aria-busy', 'false')
  await expect(list.getByText('缺货')).toHaveCount(0)
  await expect(page).toHaveURL(/sort=stock&order=asc&page=2/)
})

test('连续修改每页条数并翻页时保留新条数', async ({ page }) => {
  await page.goto('/products?order=asc')
  const list = page.getByRole('region', { name: '商品列表' })
  const nextPage = list.getByRole('button', { name: '下一页' })
  await expect(list.getByRole('row')).toHaveCount(11)
  await list.getByRole('combobox', { name: '每页条数' }).click()
  const pageSize = page.getByRole('option', { name: '每页条数：20' })
  const request = page.waitForRequest((candidate) => {
    const url = new URL(candidate.url())
    return url.pathname === '/api/demo/products' && url.searchParams.get('page') === '2'
  })

  // 两次点击在同一浏览器任务内发出，覆盖路由尚未重新渲染的窗口。
  await pageSize.evaluate((option, next) => {
    option.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    next.dispatchEvent(new MouseEvent('click', { bubbles: true }))
  }, await nextPage.elementHandle())

  expect(new URL((await request).url()).searchParams.get('pageSize')).toBe('20')
  await expect(page).toHaveURL(/order=asc&pageSize=20&page=2$/)
  await expect(list).toHaveAttribute('aria-busy', 'false')
  await expect(list.getByRole('row')).toHaveCount(17)
})

test('重新请求页码时，缓存里的旧页码不会提前改写地址', async ({ page }) => {
  await page.addInitScript(() => {
    const fetchList = window.fetch.bind(window)
    const release = new Promise<void>((resolve) => {
      window.addEventListener('release-page-four', () => resolve(), { once: true })
    })
    let pageFourAvailable = false
    window.addEventListener('enable-page-four', () => { pageFourAvailable = true }, { once: true })
    window.fetch = async (input, init) => {
      if (typeof input !== 'string') return fetchList(input, init)
      const url = new URL(input, window.location.href)
      if (url.pathname !== '/api/demo/products' || url.searchParams.get('page') !== '4') {
        return fetchList(input, init)
      }
      if (!pageFourAvailable) {
        url.searchParams.set('page', '3')
        const response = await fetchList(url.href, init)
        return Response.json({ ...await response.json(), total: 30 })
      }
      document.documentElement.dataset.pageFour = 'pending'
      await release
      return fetchList(input, init)
    }
  })

  await page.goto('/products?page=4')
  const list = page.getByRole('region', { name: '商品列表' })
  await expect(page).toHaveURL(/page=3$/)
  await expect(list.getByText('共 36 件商品')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('enable-page-four')))
  await list.getByRole('button', { name: '第 4 页' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-page-four', 'pending')
  await expect(page).toHaveURL(/page=4$/)

  await page.evaluate(() => window.dispatchEvent(new Event('release-page-four')))
  await expect(list.getByText('第 31–36 条，')).toBeVisible()
  await expect(page).toHaveURL(/page=4$/)
})

test('旧分页响应迟到时不会覆盖当前列表或页码', async ({ page }) => {
  await page.addInitScript(() => {
    const fetchList = window.fetch.bind(window)
    const release = new Promise<void>((resolve) => {
      window.addEventListener('release-old-pagination', () => resolve(), { once: true })
    })
    window.fetch = async (input, init) => {
      if (typeof input !== 'string') return fetchList(input, init)
      const url = new URL(input, window.location.href)
      if (url.pathname !== '/api/demo/products' ||
        url.searchParams.get('page') !== '2' || url.searchParams.get('pageSize') !== '10') {
        return fetchList(input, init)
      }
      document.documentElement.dataset.oldPagination = 'pending'
      init?.signal?.addEventListener('abort', () => {
        document.documentElement.dataset.oldPagination = 'aborted'
      }, { once: true })
      await release
      document.documentElement.dataset.oldPagination = 'released'
      return Response.json({ rows: [], total: 0, page: 1 })
    }
  })

  await page.goto('/products')
  const list = page.getByRole('region', { name: '商品列表' })
  const documentRoot = page.locator('html')
  await list.getByRole('button', { name: '下一页' }).click()
  await expect(documentRoot).toHaveAttribute('data-old-pagination', 'pending')
  await list.getByRole('combobox', { name: '每页条数' }).click()
  await page.getByRole('option', { name: '每页条数：20' }).click()
  await expect(documentRoot).toHaveAttribute('data-old-pagination', 'aborted')
  await expect(list.getByRole('row')).toHaveCount(21)
  await list.getByRole('button', { name: '下一页' }).click()
  await expect(list.getByRole('row')).toHaveCount(17)

  await page.evaluate(() => window.dispatchEvent(new Event('release-old-pagination')))
  await expect(documentRoot).toHaveAttribute('data-old-pagination', 'released')
  await expect(page).toHaveURL(/pageSize=20&page=2$/)
  await expect(list.getByRole('row')).toHaveCount(17)
})

test('两个页面并行局部更新会保留各自更新的字段', async ({ page, context }) => {
  const otherPage = await context.newPage()
  const pages = [page, otherPage]
  // 每个标签页是独立的演示会话上下文，分别建立登录（顺序执行，避免与另一标签页的应用启动交错）
  for (const tab of pages) await demoLogin(tab, 'admin')
  await Promise.all(pages.map(async (tab) => {
    await tab.goto('/products')
    await expect(tab.getByText('共 36 件商品')).toBeVisible()
  }))

  const updates = await Promise.all(pages.map((tab, index) => apiFetch(tab, '/api/demo/products/product-1', {
    method: 'PATCH',
    body: index === 0 ? { stock: 12 } : { price: 18.25 },
  }).then((result) => result.status)))
  expect(updates).toEqual([200, 200])
  await page.reload()
  const row = page.getByRole('row', { name: /HOME-001/ })
  await expect(row.getByText('12', { exact: true })).toBeVisible()
  await expect(row.getByText(/[¥￥]18\.25/)).toBeVisible()
})

for (const width of [820, 1280, 1440, 1920]) {
  test(`业务列表和抽屉适配 ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    const screenshotDir = 'screenshots/phase2'
    const capture = process.env.PHASE2_SCREENSHOTS === '1' && width >= 1280
    if (capture) await mkdir(screenshotDir, { recursive: true })

    for (const [route, entity, name, searchLabel, keyword] of [
      ['users', '用户', '林知远', '姓名或邮箱', 'user01@example.com'],
      ['products', '商品', '燕麦色桌面收纳盒', '商品名称或 SKU', 'HOME-001'],
    ]) {
      await page.goto(`/${route}`)
      const list = page.getByRole('region', { name: `${entity}列表` })
      const rowEditor = list.getByRole('button', { name: `编辑 ${name}` })
      const add = page.getByRole('button', { name: `新增${entity}` })
      await expect(rowEditor).toBeVisible()
      const contentOverflow = await page.locator('.admin-content').evaluate((element) => element.scrollWidth - element.clientWidth)
      const scroll = list.locator('.directory-table__scroll')
      const tableOverflow = await scroll.evaluate((element) => element.scrollWidth - element.clientWidth)
      const tableGap = await scroll.evaluate((element) => element.clientWidth - (element.querySelector('table')?.getBoundingClientRect().width ?? 0))
      expect(contentOverflow).toBeLessThanOrEqual(1)
      expect(tableGap).toBeLessThanOrEqual(1)
      expect(tableOverflow).toBeLessThanOrEqual(1)
      if (capture) await page.screenshot({ path: `${screenshotDir}/${route}-list-${width}.png`, animations: 'disabled' })

      if (width === 1440) {
        const input = page.getByRole('textbox', { name: searchLabel })
        await input.fill(keyword)
        await input.press('Enter')
        await expect(list.getByText(/共 1 (位用户|件商品)/)).toBeVisible()
        if (capture) await page.screenshot({ path: `${screenshotDir}/${route}-filtered.png`, animations: 'disabled' })
      }

      await add.click()
      const create = page.getByRole('dialog', { name: `新增${entity}` })
      await expect(create.getByRole('textbox').first()).toBeFocused()
      if (capture && width === 1440) await page.screenshot({ path: `${screenshotDir}/${route}-create.png`, animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(create).toBeHidden()
      await expect(add).toBeFocused()
      await rowEditor.click()
      const editor = page.getByRole('dialog', { name: `编辑${entity}` })
      await expect(editor.getByRole('textbox').first()).toHaveValue(name)
      if (capture && width === 1440) await page.screenshot({ path: `${screenshotDir}/${route}-edit.png`, animations: 'disabled' })
      await page.keyboard.press('Escape')
      await expect(rowEditor).toBeFocused()
    }

    if (width === 1440) {
      await page.getByRole('button', { name: '重置' }).click()
      await expect(page.getByText('共 36 件商品')).toBeVisible()
      await page.getByRole('checkbox', { name: '选择 燕麦色桌面收纳盒' }).press('Space')
      await page.getByRole('checkbox', { name: '选择 65W 氮化镓充电器' }).press('Space')
      await expect(page.getByRole('group', { name: '商品批量操作' }).getByText('已选 2 件')).toBeVisible()
      if (capture) await page.screenshot({ path: `${screenshotDir}/products-batch-selection.png`, animations: 'disabled' })
      await page.getByRole('button', { name: '批量下架' }).click()
      await expect(page.getByRole('dialog', { name: '批量下架商品' })).toBeVisible()
      if (capture) await page.screenshot({ path: `${screenshotDir}/products-batch-confirm.png`, animations: 'disabled' })
    }
  })
}
