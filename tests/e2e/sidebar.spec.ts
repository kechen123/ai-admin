import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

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
    await page.getByRole('button', { name: '收起侧栏' }).press('Space')
    await expect(page.getByRole('button', { name: '展开侧栏' })).toBeFocused()

    await page.getByRole('button', { name: '展开侧栏' }).press('Enter')
    await expect(page.getByRole('button', { name: '收起侧栏' })).toBeFocused()

    await page.reload()
    await expect(page.getByRole('button', { name: '收起侧栏' })).toBeVisible()
    expect(
      await page.evaluate(() => window.localStorage.getItem('ai-admin:sidebar-collapsed')),
    ).toBe('false')
  })

  test('多级分组可独立收起，进入子页面时展开其祖先', async ({ page }) => {
    await page.goto('/')
    const created = await apiFetch(page, '/api/demo/menus', {
      method: 'POST',
      body: {
        name: '商品目录',
        type: 'group',
        icon: 'folder',
        parentId: 'menu-business',
        sortOrder: 10,
        visible: true,
      },
    })
    expect(created.status).toBe(201)
    const groupId = created.body?.id
    expect(typeof groupId).toBe('string')
    const moved = await apiFetch(page, '/api/demo/menus/menu-products', {
      method: 'PATCH',
      body: { parentId: groupId },
    })
    expect(moved.status).toBe(200)
    await page.reload()

    const nav = page.getByRole('navigation', { name: '主导航' })
    const business = nav.getByRole('button', { name: '业务管理' })
    const catalog = nav.getByRole('button', { name: '商品目录' })
    const products = nav.getByRole('link', { name: '商品管理' })
    const categories = nav.getByRole('link', { name: '分类管理' })
    await expect(products).toBeVisible()

    await catalog.press('Space')
    await expect(catalog).toHaveAttribute('aria-expanded', 'false')
    await expect(products).toBeHidden()
    await expect(categories).toBeVisible()

    await business.click()
    await expect(business).toHaveAttribute('aria-expanded', 'false')
    await expect(catalog).toBeHidden()
    await expect(categories).toBeHidden()
    await business.click()
    await expect(catalog).toHaveAttribute('aria-expanded', 'false')
    await business.click()

    await page.getByRole('button', { name: '收起侧栏' }).click()
    await products.click()
    await page.getByRole('button', { name: '展开侧栏' }).click()
    await expect(business).toHaveAttribute('aria-expanded', 'true')
    await expect(catalog).toHaveAttribute('aria-expanded', 'true')
    await expect(products).toHaveAttribute('aria-current', 'page')
  })

  test('窄屏默认收起侧栏，手动展开后保留偏好', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/categories')
    await expect(page.getByRole('button', { name: '展开侧栏' })).toBeVisible()
    const content = page.getByRole('main')
    await expect(content.getByRole('region', { name: '分类列表' })).toBeVisible()
    expect(await content.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)

    await page.getByRole('button', { name: '展开侧栏' }).click()
    await page.reload()
    await expect(page.getByRole('button', { name: '收起侧栏' })).toBeVisible()
  })
})
