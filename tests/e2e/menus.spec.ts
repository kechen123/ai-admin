import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

const nav = (page: import('@playwright/test').Page) =>
  page.getByRole('navigation', { name: '主导航' })

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test('默认菜单分组与标题共用解析后的菜单数据', async ({ page }) => {
  await page.goto('/')
  await expect(nav(page).getByText('业务管理')).toBeVisible()
  await expect(nav(page).getByText('系统管理')).toBeVisible()
  for (const name of ['首页', '商品管理', '分类管理', '用户管理', '角色管理', '部门管理', '菜单管理', '设计系统']) {
    await expect(nav(page).getByRole('link', { name })).toBeVisible()
  }
  await nav(page).getByRole('link', { name: '用户管理' }).click()
  await expect(page).toHaveURL('/users')
  await expect(page.locator('.admin-topbar')).toContainText('用户管理')
  await expect(page).toHaveTitle('用户管理 · 后台工作台')
})

test('管理列表按真实层级展开和收起，搜索保留命中菜单的上级', async ({ page }) => {
  await page.goto('/system/menus')
  const created = await apiFetch(page, '/api/demo/menus', {
    method: 'POST',
    body: { name: '商品目录', type: 'group', icon: 'folder', parentId: 'menu-business', sortOrder: 5, visible: true },
  })
  expect(created.status).toBe(201)
  const groupId = created.body?.id
  expect(typeof groupId).toBe('string')
  const moved = await apiFetch(page, '/api/demo/menus/menu-products', {
    method: 'PATCH', body: { parentId: groupId, visible: false },
  })
  expect(moved.status).toBe(200)
  await page.reload()

  const list = page.getByRole('region', { name: '菜单列表' })
  const root = list.getByRole('row', { name: /业务管理/ })
  const group = list.getByRole('row', { name: /商品目录/ })
  const product = list.getByRole('row', { name: /商品管理/ })
  const category = list.getByRole('row', { name: /分类管理/ })
  await expect(list.getByRole('treegrid')).toBeVisible()
  await expect(list.getByText('共 4 个一级菜单')).toBeVisible()
  await expect(root).toHaveAttribute('aria-level', '1')
  await expect(group).toHaveAttribute('aria-level', '2')
  await expect(product).toHaveAttribute('aria-level', '3')
  await expect(category).toHaveAttribute('aria-level', '2')
  const [groupBox, productBox, categoryBox] = await Promise.all([group.boundingBox(), product.boundingBox(), category.boundingBox()])
  expect(groupBox!.y).toBeLessThan(productBox!.y)
  expect(productBox!.y).toBeLessThan(categoryBox!.y)

  await group.getByRole('button', { name: '收起 商品目录' }).press('Space')
  await expect(group.getByRole('button', { name: '展开 商品目录' })).toBeFocused()
  await expect(product).toHaveCount(0)
  await expect(category).toBeVisible()
  await root.getByRole('button', { name: '收起 业务管理' }).click()
  await expect(group).toHaveCount(0)
  await expect(category).toHaveCount(0)

  const filters = page.getByRole('form', { name: '菜单筛选' })
  const keyword = filters.getByRole('textbox', { name: '菜单名称或路由' })
  await keyword.fill('products')
  await filters.getByRole('combobox', { name: '菜单状态' }).click()
  await page.getByRole('option', { name: /隐藏$/ }).click()
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(group.getByRole('button', { name: '收起 商品目录' })).toBeVisible()
  await expect(product.getByText('隐藏', { exact: true })).toBeVisible()
  await expect(product.getByRole('button', { name: '编辑 商品管理' })).toBeEnabled()
  await expect(category).toHaveCount(0)
  await expect(list.getByText('共 1 个一级菜单')).toBeVisible()
})

test('菜单编辑后侧栏立即更新，刷新后保留', async ({ page }) => {
  await page.goto('/system/menus')
  const keyword = page.getByRole('form', { name: '菜单筛选' }).getByRole('textbox', { name: '菜单名称或路由' })
  await keyword.fill('用户管理')
  await keyword.press('Enter')
  await page.getByRole('button', { name: '编辑 用户管理' }).click()
  const edit = page.getByRole('dialog', { name: '编辑菜单' })
  await edit.getByRole('textbox', { name: '菜单名称*' }).fill('用户中心')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  // 侧栏立即更新（无需刷新），顶栏标题共用同一份菜单数据
  await expect(nav(page).getByRole('link', { name: '用户中心' })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '用户管理' })).toHaveCount(0)
  await page.goto('/users')
  await expect(page.locator('.admin-topbar__title')).toHaveText('用户中心')
  await expect(page).toHaveTitle('用户中心 · 后台工作台')
  await page.reload()
  await expect(nav(page).getByRole('link', { name: '用户中心' })).toBeVisible()
})

test('隐藏父节点收起整棵子树，无可见子项的组不占导航', async ({ page }) => {
  await page.goto('/system/menus')
  await page.getByRole('button', { name: '编辑 业务管理' }).click()
  const hideGroup = page.getByRole('dialog', { name: '编辑菜单' })
  await hideGroup.getByRole('combobox', { name: '显示状态*' }).click()
  await page.getByRole('option', { name: '隐藏' }).click()
  await hideGroup.getByRole('button', { name: '保存修改' }).click()
  await expect(hideGroup).toBeHidden()
  await expect(nav(page).getByText('业务管理')).toHaveCount(0)
  await expect(nav(page).getByRole('link', { name: '商品管理' })).toHaveCount(0)
  await expect(nav(page).getByRole('link', { name: '分类管理' })).toHaveCount(0)

  // 分别隐藏全部子项后，组本身也不占导航
  await page.getByRole('button', { name: '编辑 业务管理' }).click()
  const showGroup = page.getByRole('dialog', { name: '编辑菜单' })
  await showGroup.getByRole('combobox', { name: '显示状态*' }).click()
  await page.getByRole('option', { name: '显示' }).click()
  await showGroup.getByRole('button', { name: '保存修改' }).click()
  await expect(showGroup).toBeHidden()
  for (const name of ['商品管理', '分类管理']) {
    await page.getByRole('button', { name: `编辑 ${name}` }).click()
    const drawer = page.getByRole('dialog', { name: '编辑菜单' })
    await drawer.getByRole('combobox', { name: '显示状态*' }).click()
    await page.getByRole('option', { name: '隐藏' }).click()
    await drawer.getByRole('button', { name: '保存修改' }).click()
    await expect(drawer).toBeHidden()
  }
  await expect(nav(page).getByText('业务管理')).toHaveCount(0)
})

test('拒绝无效路由、重复路由、非法层级与循环', async ({ page }) => {
  await page.goto('/system/menus')
  const attempts = await Promise.all([
    // 未注册路由
    apiFetch(page, '/api/demo/menus/menu-products', { method: 'PATCH', body: { routeId: 'nope' } }),
    // 重复路由（users 已被用户管理占用）
    apiFetch(page, '/api/demo/menus/menu-categories', { method: 'PATCH', body: { routeId: 'users' } }),
    // 自身与后代作为上级（循环）
    apiFetch(page, '/api/demo/menus/menu-business', { method: 'PATCH', body: { parentId: 'menu-business' } }),
    apiFetch(page, '/api/demo/menus/menu-business', { method: 'PATCH', body: { parentId: 'menu-products' } }),
    // 非法层级：页面链接不能包含子项
    apiFetch(page, '/api/demo/menus/menu-users', { method: 'PATCH', body: { parentId: 'menu-home' } }),
    // 同级名称冲突（标识冲突）
    apiFetch(page, '/api/demo/menus', {
      method: 'POST',
      body: { name: '商品管理', type: 'group', routeId: null, icon: 'folder', parentId: 'menu-business', sortOrder: 90, visible: true, permission: null },
    }),
    // 重复路由（新增页面链接占用 home）
    apiFetch(page, '/api/demo/menus', {
      method: 'POST',
      body: { name: '重复首页', type: 'page', routeId: 'home', icon: 'house', parentId: null, sortOrder: 90, visible: true, permission: null },
    }),
    // 非法图标（白名单外）
    apiFetch(page, '/api/demo/menus', {
      method: 'POST',
      body: { name: '坏图标', type: 'group', routeId: null, icon: 'not-an-icon', parentId: null, sortOrder: 90, visible: true, permission: null },
    }),
  ])
  expect(attempts.map((attempt) => attempt.status)).toEqual([400, 409, 400, 400, 400, 409, 409, 400])
  expect(attempts[0].body?.field).toBe('routeId')
  expect(attempts[4].body?.field).toBe('parentId')
})

test('删除有子项的分组被拒，叶节点可删除', async ({ page }) => {
  await page.goto('/system/menus')
  expect((await apiFetch(page, '/api/demo/menus/menu-business', { method: 'DELETE' })).status).toBe(409)

  await page.getByRole('button', { name: '删除 分类管理' }).click()
  const dialog = page.getByRole('dialog', { name: '删除菜单' })
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除菜单', { exact: true })).toBeVisible()
  await expect(page.getByRole('row', { name: /分类管理/ })).toHaveCount(0)
})

test('菜单可见权限只收窄导航，不改变页面访问权', async ({ page, context }) => {
  const staffPage = await context.newPage()
  await demoLogin(staffPage, 'staff')
  await staffPage.goto('/products')
  await expect(staffPage.getByRole('heading', { name: '商品管理' })).toBeVisible()
  expect((await apiFetch(staffPage, '/api/demo/menus/tree')).status).toBe(403)

  // 给商品管理菜单配置普通员工没有的可见权限
  await page.goto('/system/menus')
  await page.getByRole('button', { name: '编辑 商品管理' }).click()
  const edit = page.getByRole('dialog', { name: '编辑菜单' })
  await edit.getByRole('combobox', { name: '菜单可见权限' }).click()
  await page.getByRole('option', { name: '用户管理 · 删除用户' }).click()
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()

  // 员工侧栏收起该项（其他标签页下次导航 / 刷新读取最新菜单），
  // 但已有路由继续按注册表的页面访问权判断
  await staffPage.goto('/products')
  await expect(nav(staffPage).getByRole('link', { name: '商品管理' })).toHaveCount(0)
  await expect(staffPage.getByRole('heading', { name: '商品管理' })).toBeVisible()
  // 管理员仍可见
  await expect(nav(page).getByRole('link', { name: '商品管理' })).toBeVisible()
})

test('没有对应菜单项时标题回退注册标题', async ({ page }) => {
  await page.goto('/system/menus')
  await page.getByRole('button', { name: '删除 设计系统' }).click()
  const dialog = page.getByRole('dialog', { name: '删除菜单' })
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除菜单', { exact: true })).toBeVisible()
  await expect(nav(page).getByRole('link', { name: '设计系统' })).toHaveCount(0)

  await page.goto('/design-system')
  await expect(page.locator('.admin-topbar__title')).toHaveText('设计系统')
  await expect(page).toHaveTitle('设计系统 · 后台工作台')
})
