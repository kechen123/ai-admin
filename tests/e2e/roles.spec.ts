import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test('角色列表支持名称或编码搜索与状态筛选', async ({ page }) => {
  await page.goto('/system/roles')
  const list = page.getByRole('region', { name: '角色列表' })
  const filters = page.getByRole('form', { name: '角色筛选' })
  await expect(list.getByText('共 5 个角色')).toBeVisible()
  await expect(list.getByRole('row', { name: /管理员/ }).getByText('内置')).toBeVisible()

  const keyword = filters.getByRole('textbox', { name: '角色名称或编码' })
  await keyword.fill('staff')
  await keyword.press('Enter')
  await expect(list.getByText('共 1 个角色')).toBeVisible()
  await expect(list.getByRole('row', { name: /普通员工/ })).toBeVisible()

  await filters.getByRole('button', { name: '重置' }).click()
  await filters.getByRole('combobox', { name: '角色状态' }).click()
  await page.getByRole('option', { name: '停用' }).click()
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(list.getByText('共 1 个角色')).toBeVisible()
  await expect(list.getByRole('row', { name: /历史角色/ })).toBeVisible()
})

test('新增和编辑角色资料：校验、唯一编码与失败反馈', async ({ page }) => {
  await page.goto('/system/roles')
  const addButton = page.getByRole('button', { name: '新增角色' })
  await addButton.click()
  const create = page.getByRole('dialog', { name: '新增角色' })
  const name = create.getByRole('textbox', { name: '角色名称*' })
  const code = create.getByRole('textbox', { name: '角色编码*' })
  await expect(name).toBeFocused()
  await create.getByRole('button', { name: '新增角色' }).click()
  await expect(create.getByText('角色名称须为 2–30 个字符。')).toBeVisible()

  await name.fill('验收角色')
  await code.fill('bad code!')
  await create.getByRole('button', { name: '新增角色' }).click()
  await expect(create.getByText('角色编码须为 2–30 个字母、数字、连字符或下划线。')).toBeVisible()

  await code.fill('staff')
  await create.getByRole('button', { name: '新增角色' }).click()
  await expect(create.getByText('该编码已被其他角色使用。')).toBeVisible()
  await expect(name).toHaveValue('验收角色')

  await code.fill('accept-role')
  await create.getByRole('button', { name: '新增角色' }).click()
  await expect(create).toBeHidden()
  await expect(page.getByRole('row', { name: /验收角色/ })).toBeVisible()

  await page.getByRole('button', { name: '编辑 验收角色' }).click()
  const edit = page.getByRole('dialog', { name: '编辑角色' })
  await edit.getByRole('textbox', { name: '角色名称*' }).fill('验收角色改')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await expect(page.getByRole('row', { name: /验收角色改/ })).toBeVisible()
})

test('按模块配置权限，非法权限值被拒绝且内置角色授权锁定', async ({ page }) => {
  await page.goto('/system/roles')
  // 历史角色仅 1 项授权，按模块勾选后增加
  await page.getByRole('button', { name: '配置权限 历史角色' }).click()
  const drawer = page.getByRole('dialog', { name: '配置「历史角色」的权限' })
  await expect(drawer.getByText('用户管理', { exact: true })).toBeVisible()
  await expect(drawer.getByText('商品管理', { exact: true })).toBeVisible()
  await expect(drawer.getByText('数据字典', { exact: true })).toBeVisible()
  await expect(drawer.getByRole('checkbox', { name: '查看商品' })).toBeChecked()
  const search = drawer.getByRole('textbox', { name: '搜索权限' })
  await search.fill('查看用户')
  await expect(drawer.getByRole('checkbox', { name: '删除用户' })).toHaveCount(0)
  await drawer.getByRole('checkbox', { name: '查看用户' }).press('Space')
  await expect(drawer.getByRole('status')).toHaveText('新增 1 项 查看用户')
  await search.clear()
  await drawer.getByRole('checkbox', { name: '仅看已选' }).press('Space')
  await expect(drawer.getByRole('checkbox', { name: '查看商品' })).toBeChecked()
  await expect(drawer.getByRole('checkbox', { name: '删除用户' })).toHaveCount(0)
  await drawer.getByRole('button', { name: '保存修改' }).click()
  await expect(drawer).toBeHidden()
  await expect(page.getByText('已保存角色授权修改', { exact: true })).toBeVisible()
  await expect(page.getByRole('row', { name: /历史角色/ }).getByRole('gridcell', { name: '2', exact: true })).toBeVisible()

  // 内置管理员角色：授权锁定（勾选禁用）
  await page.getByRole('button', { name: '配置权限 管理员' }).click()
  const locked = page.getByRole('dialog', { name: '配置「管理员」的权限' })
  await expect(locked.getByText('内置管理员角色的授权已锁定，始终拥有全部权限。')).toBeVisible()
  await expect(locked.getByRole('checkbox', { name: '查看商品' })).toBeDisabled()
  await page.keyboard.press('Escape')
  await expect(locked).toBeHidden()

  // API 校验：非法权限值与内置角色均被拒绝
  expect((await apiFetch(page, '/api/demo/roles/role-admin/permissions', {
    method: 'PATCH', body: { permissions: ['products:view'] },
  })).status).toBe(400)
  const invalid = await apiFetch(page, '/api/demo/roles/role-ops/permissions', {
    method: 'PATCH', body: { permissions: ['users:drop-table'] },
  })
  expect(invalid.status).toBe(400)
  expect(invalid.body?.field).toBe('permissions')
  expect((await apiFetch(page, '/api/demo/roles/role-ops/permissions', {
    method: 'PATCH', body: { permissions: 'not-an-array' },
  })).status).toBe(400)
})

test('被引用角色拒绝删除，未引用角色可删除，内置角色受保护', async ({ page }) => {
  await page.goto('/system/roles')
  await page.getByRole('button', { name: '删除 运营助理' }).click()
  const blocked = page.getByRole('dialog', { name: '删除角色' })
  await blocked.getByRole('button', { name: '删除' }).click()
  await expect(blocked.getByText('该角色仍有用户引用，请先移除关联用户或停用该角色。')).toBeVisible()
  await blocked.getByRole('button', { name: '取消' }).click()

  await page.getByRole('button', { name: '删除 历史角色' }).click()
  const dialog = page.getByRole('dialog', { name: '删除角色' })
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除角色', { exact: true })).toBeVisible()
  await expect(page.getByRole('row', { name: /历史角色/ })).toHaveCount(0)

  await expect(page.getByRole('button', { name: '删除 管理员' })).toHaveCount(0)
  expect((await apiFetch(page, '/api/demo/roles/role-admin', { method: 'DELETE' })).status).toBe(400)
})

test('启停角色保留授权配置，并同步到正在使用的会话', async ({ page, context }) => {
  // 另一标签页：普通员工会话（依赖 role-staff 的 products:update）
  const staffPage = await context.newPage()
  await demoLogin(staffPage, 'staff')
  await staffPage.goto('/products')
  await expect(staffPage.getByRole('button', { name: '编辑 燕麦色桌面收纳盒' })).toBeVisible()

  await page.goto('/system/roles')
  // 撤销编辑商品授权 → 员工会话的编辑入口消失（同源其他标签页即时刷新）
  await page.getByRole('button', { name: '配置权限 普通员工' }).click()
  const drawer = page.getByRole('dialog', { name: '配置「普通员工」的权限' })
  await drawer.getByRole('checkbox', { name: '编辑商品' }).scrollIntoViewIfNeeded()
  await drawer.getByRole('checkbox', { name: '编辑商品' }).uncheck({ force: true })
  await drawer.getByRole('button', { name: '保存修改' }).click()
  await expect(drawer).toBeHidden()
  await expect(staffPage.getByRole('button', { name: '编辑 燕麦色桌面收纳盒' })).toHaveCount(0)

  // 停用角色：授权配置保留（权限数不变），重新启用后恢复
  const staffRow = page.getByRole('row', { name: /普通员工/ })
  await expect(staffRow.getByRole('gridcell', { name: '5', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '停用 普通员工' }).click()
  const confirm = page.getByRole('dialog', { name: '停用角色「普通员工」' })
  await confirm.getByRole('button', { name: '停用' }).click()
  await expect(page.getByText('已停用角色', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '启用 普通员工' })).toBeVisible()
  await expect(staffRow.getByText('停用', { exact: true })).toBeVisible()
  await expect(staffRow.getByRole('gridcell', { name: '5', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '启用 普通员工' }).click()
  await page.getByRole('dialog', { name: '启用角色「普通员工」' }).getByRole('button', { name: '启用' }).click()
  await expect(page.getByText('已启用角色', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '停用 普通员工' })).toBeVisible()
})

test('分配角色独立校验，仅有用户编辑权限的账号不能提权', async ({ page, context }) => {
  // 给普通员工追加用户编辑权限（不含分配角色）
  await page.goto('/system/roles')
  await page.getByRole('button', { name: '配置权限 普通员工' }).click()
  const drawer = page.getByRole('dialog', { name: '配置「普通员工」的权限' })
  await drawer.getByRole('checkbox', { name: '编辑用户' }).scrollIntoViewIfNeeded()
  await drawer.getByRole('checkbox', { name: '编辑用户' }).check({ force: true })
  await drawer.getByRole('button', { name: '保存修改' }).click()
  await expect(drawer).toBeHidden()

  const staffPage = await context.newPage()
  await demoLogin(staffPage, 'staff')
  await staffPage.goto('/users')
  await expect(staffPage.getByRole('button', { name: '编辑 许南初' })).toBeVisible()

  // 改资料可以；改角色关联被拒且数据未变
  const renamed = await apiFetch(staffPage, '/api/demo/users/5', {
    method: 'PATCH', body: { name: '许南初改' },
  })
  expect(renamed.status).toBe(200)
  const escalated = await apiFetch(staffPage, '/api/demo/users/5', {
    method: 'PATCH', body: { roleIds: ['role-admin'] },
  })
  expect(escalated.status).toBe(403)
  const after = await apiFetch(staffPage, '/api/demo/users?keyword=user05')
  expect(after.status).toBe(200)
  const rows = after.body?.rows as { id: string; roleIds: string[] }[]
  expect(rows.find((row) => row.id === '5')?.roleIds).toEqual(['role-staff'])
})

test('角色成员从真实用户关联查询', async ({ page }) => {
  await page.goto('/system/roles')
  await page.getByRole('button', { name: '查看成员 普通员工' }).click()
  const drawer = page.getByRole('dialog', { name: '普通员工成员' })
  await expect(drawer.getByRole('gridcell', { name: '周亦舟' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()

  await page.getByRole('button', { name: '查看成员 历史角色' }).click()
  const empty = page.getByRole('dialog', { name: '历史角色成员' })
  await expect(empty.getByText(/暂无成员/)).toBeVisible()
  await page.keyboard.press('Escape')
})
