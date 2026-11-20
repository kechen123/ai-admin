import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test.describe('侧栏展开与折叠', () => {
  test('默认展开；收起后保留图标与名称提示，刷新后偏好保持', async ({ page }) => {
    await page.goto('/')

    const collapseButton = page.getByRole('button', { name: '收起侧栏' })
    const expandButton = page.getByRole('button', { name: '展开侧栏' })

    // 默认展开
    await expect(collapseButton).toBeVisible()
    await expect(collapseButton).toHaveAttribute('aria-expanded', 'true')

    // 收起
    await collapseButton.click()
    await expect(expandButton).toBeVisible()
    await expect(expandButton).toHaveAttribute('aria-expanded', 'false')

    // 收起后菜单仍有可点击图标与可访问名称
    const designLink = page.getByRole('navigation', { name: '主导航' }).getByRole('link', {
      name: '设计系统',
    })
    await expect(designLink).toBeVisible()

    // 菜单名称提示
    await designLink.hover()
    await expect(page.getByRole('tooltip', { name: '设计系统' })).toBeVisible()

    // 偏好写入带命名空间的 localStorage 键
    expect(
      await page.evaluate(() => window.localStorage.getItem('ai-admin:sidebar-collapsed')),
    ).toBe('true')

    // 刷新后保持折叠
    await page.reload()
    await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
    await expect(
      page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '设计系统' }),
    ).toBeVisible()
  })

  test('展开后刷新保持展开', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '收起侧栏' }).click()
    await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()

    await page.getByRole('button', { name: '展开侧栏' }).click()
    await expect(page.getByRole('button', { name: '收起侧栏' })).toBeVisible()

    await page.reload()
    await expect(page.getByRole('button', { name: '收起侧栏' })).toBeVisible()
    expect(
      await page.evaluate(() => window.localStorage.getItem('ai-admin:sidebar-collapsed')),
    ).toBe('false')
  })
})
