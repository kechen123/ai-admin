import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

const nav = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: '主导航' })

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test.describe('导航与菜单高亮', () => {
  test('点击菜单跳转，菜单高亮、页面标题与文档标题一致', async ({ page }) => {
    await page.goto('/')

    const homeLink = nav(page).getByRole('link', { name: '首页' })
    const designLink = nav(page).getByRole('link', { name: '设计系统' })

    await expect(homeLink).toHaveAttribute('aria-current', 'page')
    await expect(designLink).not.toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.admin-topbar')).toContainText('首页')
    await expect(page).toHaveTitle('首页 · 后台工作台')

    await designLink.click()
    await expect(page).toHaveURL('/design-system')
    await expect(designLink).toHaveAttribute('aria-current', 'page')
    await expect(homeLink).not.toHaveAttribute('aria-current', 'page')
    await expect(page.locator('.admin-topbar')).toContainText('设计系统')
    await expect(page).toHaveTitle('设计系统 · 后台工作台')

    await homeLink.click()
    await expect(page).toHaveURL('/')
    await expect(homeLink).toHaveAttribute('aria-current', 'page')
  })

  test('直接打开子路由 /design-system 时高亮与标题正确', async ({ page }) => {
    await page.goto('/design-system')
    await expect(nav(page).getByRole('link', { name: '设计系统' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page.locator('.admin-topbar')).toContainText('设计系统')
    await expect(page).toHaveTitle('设计系统 · 后台工作台')
  })

  for (const path of ['/design-system/', '/DESIGN-SYSTEM']) {
    test(`直接打开 ${path} 时页面、菜单和标题一致`, async ({ page }) => {
      await page.goto(path)
      await expect(page.getByRole('heading', { name: '设计系统' })).toBeVisible()
      await expect(nav(page).getByRole('link', { name: '设计系统' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      await expect(page.locator('.admin-topbar__title')).toHaveText('设计系统')
      await expect(page).toHaveTitle('设计系统 · 后台工作台')
    })
  }

  test('刷新后菜单高亮与标题保持一致', async ({ page }) => {
    await page.goto('/design-system')
    await page.reload()
    await expect(nav(page).getByRole('link', { name: '设计系统' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(page).toHaveTitle('设计系统 · 后台工作台')
  })

  test('浏览器前进后退时菜单高亮跟随', async ({ page }) => {
    await page.goto('/')
    await nav(page).getByRole('link', { name: '设计系统' }).click()
    await expect(page).toHaveURL('/design-system')

    await page.goBack()
    await expect(page).toHaveURL('/')
    await expect(nav(page).getByRole('link', { name: '首页' })).toHaveAttribute(
      'aria-current',
      'page',
    )

    await page.goForward()
    await expect(page).toHaveURL('/design-system')
    await expect(nav(page).getByRole('link', { name: '设计系统' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  test('未知路径提供可用的返回首页入口', async ({ page }) => {
    await page.goto('/not-existing-page')
    await expect(page.getByRole('heading', { name: '页面不存在' })).toBeVisible()
    await expect(page.locator('.admin-topbar')).toContainText('页面不存在')

    await page.getByRole('link', { name: '返回首页' }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { name: '后台工作台' })).toBeVisible()
    await expect(nav(page).getByRole('link', { name: '首页' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })
})
