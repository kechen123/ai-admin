import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

const nav = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: '主导航' })

test('三种身份的侧栏与首页快捷入口按权限收口', async ({ page }) => {
  await demoLogin(page, 'admin')
  await page.goto('/')
  for (const name of ['首页', '用户管理', '商品管理', '分类管理', '设计系统']) {
    await expect(nav(page).getByRole('link', { name })).toBeVisible()
  }
  await expect(page.getByRole('link', { name: '查看用户管理' })).toBeVisible()
  await expect(page.getByRole('link', { name: '查看设计系统' })).toBeVisible()

  await demoLogin(page, 'staff')
  await page.goto('/')
  await expect(nav(page).getByRole('link', { name: '用户管理' })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '商品管理' })).toBeVisible()
  await expect(page.getByRole('link', { name: '查看用户管理' })).toBeVisible()

  await demoLogin(page, 'viewer')
  await page.goto('/')
  await expect(nav(page).getByRole('link', { name: '商品管理' })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '分类管理' })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '设计系统' })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '用户管理' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: '查看用户管理' })).toHaveCount(0)
  await expect(page.getByRole('link', { name: '查看设计系统' })).toBeVisible()
  await page.getByRole('link', { name: '查看商品管理', exact: true }).click()
  await expect(page.getByRole('heading', { name: '商品管理' })).toBeVisible()
  await nav(page).getByRole('link', { name: '首页' }).click()
  await expect(page.getByRole('link', { name: '继续访问商品管理' })).toBeVisible()
  await expect(page.getByRole('link', { name: '查看分类管理', exact: true })).toBeVisible()
})

test('直接访问越权页面得到 403 反馈，业务页面不挂载', async ({ page }) => {
  await demoLogin(page, 'viewer')
  await page.goto('/users')
  await expect(page.getByRole('heading', { name: '无权访问' })).toBeVisible()
  await expect(page.getByRole('region', { name: '用户列表' })).toHaveCount(0)
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(page).toHaveURL('/')
  await expect(page.getByRole('heading', { name: '后台工作台' })).toBeVisible()
})

test('行操作、批量工具栏与恢复入口按权限收口', async ({ page }) => {
  await demoLogin(page, 'staff')
  await page.goto('/users')
  await expect(page.getByRole('button', { name: '新增用户' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^编辑 / })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^删除 / })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^更多操作 |^更多用户操作$/ })).toHaveCount(0)
  await expect(page.getByRole('region', { name: '用户列表' })).toBeVisible()

  await page.goto('/products')
  await expect(page.getByRole('button', { name: '新增商品' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^删除 / })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '恢复演示数据' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '编辑 燕麦色桌面收纳盒' })).toBeVisible()
  // 员工可编辑商品（批量上下架同属编辑能力）
  await expect(page.getByRole('checkbox', { name: '选择 燕麦色桌面收纳盒' })).toBeVisible()

  await demoLogin(page, 'viewer')
  await page.goto('/products')
  await expect(page.getByRole('button', { name: '编辑 燕麦色桌面收纳盒' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: /^删除 / })).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: '选择 燕麦色桌面收纳盒' })).toHaveCount(0)
})

test('受限身份向真实端点发请求返回 403 且数据未变', async ({ page }) => {
  await demoLogin(page, 'staff')
  await page.goto('/products')
  const before = await apiFetch(page, '/api/demo/users?pageSize=20')
  expect(before.status).toBe(200)

  const deniedCreate = await apiFetch(page, '/api/demo/users', {
    method: 'POST',
    body: { name: '越权新增', email: 'escalate@example.com', department: '工程研发', status: 'active', notes: '' },
  })
  expect(deniedCreate.status).toBe(403)

  const deniedDelete = await apiFetch(page, '/api/demo/products/product-1', { method: 'DELETE' })
  expect(deniedDelete.status).toBe(403)

  const deniedUserDelete = await apiFetch(page, '/api/demo/users/1', { method: 'DELETE' })
  expect(deniedUserDelete.status).toBe(403)

  const users = await apiFetch(page, '/api/demo/users?pageSize=20')
  expect(users.status).toBe(200)
  expect(users.body?.total).toBe(26)
  expect(JSON.stringify(users.body?.rows)).not.toContain('越权新增')

  const products = await apiFetch(page, '/api/demo/products?pageSize=20')
  expect(products.body?.total).toBe(36)
  expect(JSON.stringify(products.body?.rows)).toContain('product-1')
})

test('缺少模块查看权限的接口返回 403', async ({ page }) => {
  await demoLogin(page, 'viewer')
  await page.goto('/products')
  expect((await apiFetch(page, '/api/demo/users')).status).toBe(403)
  expect((await apiFetch(page, '/api/demo/products')).status).toBe(200)
  expect((await apiFetch(page, '/api/demo/categories/tree')).status).toBe(200)
})
