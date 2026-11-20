import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

test.describe('示例数据表格', () => {
  test.beforeEach(async ({ page }) => {
    await demoLogin(page, 'admin')
  })

  test('加载并展示示例记录', async ({ page }) => {
    await page.goto('/design-system')
    const grid = page.getByRole('grid')
    await expect(grid).toBeVisible()
    await expect(grid.getByText('示例记录 001')).toBeVisible()
    await expect(grid.getByText('示例记录 006')).toBeVisible()
  })

  test('关键字与状态筛选、清空筛选、无匹配提示', async ({ page }) => {
    await page.goto('/design-system')
    const grid = page.getByRole('grid')
    await expect(grid.getByText('示例记录 001')).toBeVisible()

    // 关键字筛选
    await page.getByRole('textbox', { name: '关键字筛选' }).fill('003')
    await expect(grid.getByText('示例记录 003')).toBeVisible()
    await expect(grid.getByText('示例记录 001')).toBeHidden()

    // 清空筛选
    await page.getByRole('button', { name: '清空筛选' }).click()
    await expect(grid.getByText('示例记录 001')).toBeVisible()

    // 状态筛选
    await page.getByRole('combobox', { name: '状态筛选' }).click()
    await page.getByRole('option', { name: '停用' }).click()
    await expect(grid.getByText('示例记录 004')).toBeVisible()
    await expect(grid.getByText('示例记录 001')).toBeHidden()

    // 无匹配提示
    await page.getByRole('textbox', { name: '关键字筛选' }).fill('不存在的关键字')
    await expect(page.getByText('无匹配记录，请调整筛选条件')).toBeVisible()

    await page.getByRole('button', { name: '清空筛选' }).click()
    await expect(grid.getByText('示例记录 001')).toBeVisible()
  })

  test('行操作打开对应记录的详情抽屉，关闭后焦点恢复', async ({ page }) => {
    const records = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/demo/records' && response.request().method() === 'GET')
    await page.goto('/design-system')
    expect((await records).ok()).toBe(true)
    const grid = page.getByRole('grid')
    await expect(grid.getByText('示例记录 001')).toBeVisible()

    const firstDetailButton = grid.getByRole('button', { name: '详情' }).first()
    await firstDetailButton.click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('记录详情')
    await expect(dialog).toContainText('REC-2026-001')
    await expect(dialog).toContainText('示例记录 001')

    await expect(dialog.getByRole('button', { name: '关闭' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(firstDetailButton).toBeFocused()
  })

  test('演示请求场景：加载、失败重试、空数据', async ({ page }) => {
    await page.goto('/design-system')
    const grid = page.getByRole('grid')
    await expect(grid.getByText('示例记录 001')).toBeVisible()

    // 失败 + 重试
    await page.getByRole('combobox', { name: '演示请求场景' }).click()
    await page.getByRole('option', { name: '请求失败' }).click()
    await expect(page.getByText('示例请求失败，无法加载演示数据。')).toBeVisible()
    const retryResponse = page.waitForResponse(
      (response) => new URL(response.url()).searchParams.get('scenario') === 'error',
    )
    await page.getByRole('button', { name: '重试' }).click()
    expect((await retryResponse).status()).toBe(500)
    await expect(page.getByText('示例请求失败，无法加载演示数据。')).toBeVisible()

    // 空数据
    await page.getByRole('combobox', { name: '演示请求场景' }).click()
    await page.getByRole('option', { name: '空数据' }).click()
    await expect(page.getByText('暂无数据')).toBeVisible()

    // 恢复正常
    await page.getByRole('combobox', { name: '演示请求场景' }).click()
    await page.getByRole('option', { name: '正常' }).click()
    await expect(grid.getByText('示例记录 001')).toBeVisible()
  })

})

test.describe('演示拦截启动失败', () => {
  // 未登录上下文：演示拦截不可用时无法建立会话，页面保留导航并显示提示
  test('演示拦截启动失败时，页面可用且不发送示例请求', async ({ page }) => {
    await page.addInitScript(() => {
      ServiceWorkerContainer.prototype.register = () =>
        Promise.reject(new Error('模拟浏览器禁止注册 Service Worker'))
    })
    const demoRequests: string[] = []
    page.on('request', (request) => {
      if (new URL(request.url()).pathname === '/api/demo/records') {
        demoRequests.push(request.url())
      }
    })

    await page.goto('/')
    const startupFailure = page.waitForEvent('console', (message) =>
      message.type() === 'error' && message.text().includes('模拟浏览器禁止注册 Service Worker'))
    await page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '设计系统' }).click()
    await startupFailure
    await expect(page.getByText('演示数据服务启动失败。', { exact: false })).toBeVisible()
    await expect(page.getByRole('button', { name: '提交' })).toBeEnabled()
    await expect(page.getByRole('grid')).toHaveCount(0)
    expect(demoRequests).toEqual([])
  })
})
