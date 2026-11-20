import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test('部门树与列表联动，搜索与状态筛选', async ({ page }) => {
  await page.goto('/system/departments')
  const tree = page.getByRole('tree', { name: '部门树' })
  const list = page.getByRole('region', { name: '部门列表' })
  await expect(tree).toBeVisible()
  await expect(list.getByText('共 6 个部门')).toBeVisible()
  await expect(tree.getByRole('treeitem', { name: '产品设计' })).toBeVisible()

  await tree.getByRole('treeitem', { name: '产品设计' }).click()
  await expect(list.getByText('共 2 个部门')).toBeVisible()
  await expect(list.getByRole('row', { name: /用户体验组/ })).toBeVisible()

  const filters = page.getByRole('form', { name: '部门筛选' })
  await filters.getByRole('textbox', { name: '部门名称或编码' }).fill('engineering')
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(list.getByText('未找到符合条件的部门')).toBeVisible()
  await filters.getByRole('button', { name: '重置' }).click()
  await expect(list.getByText('共 2 个部门')).toBeVisible()

  await tree.getByRole('treeitem', { name: '全部部门' }).click()
  await filters.getByRole('combobox', { name: '部门状态' }).click()
  await page.getByRole('option', { name: '停用' }).click()
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(list.getByText('共 1 个部门')).toBeVisible()
  await expect(list.getByRole('row', { name: /历史部门/ })).toBeVisible()
})

test('新增和编辑部门：校验、唯一编码与上级排除自身及后代', async ({ page }) => {
  await page.goto('/system/departments')
  const addButton = page.getByRole('button', { name: '新增部门' })
  await addButton.click()
  const create = page.getByRole('dialog', { name: '新增部门' })
  const name = create.getByRole('textbox', { name: '部门名称*' })
  const code = create.getByRole('textbox', { name: '部门编码*' })
  await expect(name).toBeFocused()
  await create.getByRole('button', { name: '新增部门' }).click()
  await expect(create.getByText('部门名称须为 2–30 个字符。')).toBeVisible()

  await name.fill('验收部门')
  await code.fill('design')
  await create.getByRole('textbox', { name: '排序值*' }).fill('60')
  await create.getByRole('button', { name: '新增部门' }).click()
  await expect(create.getByText('该编码已被其他部门使用。')).toBeVisible()

  await code.fill('accept-dept')
  await create.getByRole('button', { name: '新增部门' }).click()
  await expect(create).toBeHidden()
  await expect(page.getByRole('row', { name: /验收部门/ })).toBeVisible()

  // 编辑时上级选项排除自身及后代
  await page.getByRole('button', { name: '编辑 产品设计' }).click()
  const edit = page.getByRole('dialog', { name: '编辑部门' })
  await edit.getByRole('combobox', { name: '上级部门' }).click()
  await expect(page.getByRole('option', { name: '无上级部门' })).toBeVisible()
  await expect(page.getByRole('option', { name: '工程研发' })).toBeVisible()
  await expect(page.getByRole('option', { name: '产品设计' })).toHaveCount(0)
  await expect(page.getByRole('option', { name: '用户体验组' })).toHaveCount(0)
  await edit.getByRole('button', { name: '取消' }).click()
  await expect(edit).toBeHidden()

  // Mock 拒绝自身、后代和不存在的上级
  const attempts = await Promise.all([
    apiFetch(page, '/api/demo/departments/dept-design', { method: 'PATCH', body: { parentId: 'dept-design' } }),
    apiFetch(page, '/api/demo/departments/dept-design', { method: 'PATCH', body: { parentId: 'dept-design-ux' } }),
    apiFetch(page, '/api/demo/departments/dept-design', { method: 'PATCH', body: { parentId: 'nope' } }),
  ])
  for (const attempt of attempts) {
    expect(attempt.status).toBe(400)
    expect(attempt.body?.field).toBe('parentId')
  }
})

test('删除前检查子部门与用户关联并反馈原因', async ({ page }) => {
  await page.goto('/system/departments')

  await page.getByRole('button', { name: '删除 产品设计' }).click()
  const blocked = page.getByRole('dialog', { name: '删除部门' })
  await blocked.getByRole('button', { name: '删除' }).click()
  await expect(blocked.getByText('该部门仍有子部门，请先移除或调整子部门。')).toBeVisible()
  await blocked.getByRole('button', { name: '取消' }).click()

  await page.getByRole('button', { name: '删除 用户体验组' }).click()
  const dialog = page.getByRole('dialog', { name: '删除部门' })
  await dialog.getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除部门', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: '删除 产品设计' }).click()
  const members = page.getByRole('dialog', { name: '删除部门' })
  await members.getByRole('button', { name: '删除' }).click()
  await expect(members.getByText('该部门仍有用户关联，请先调整用户的部门分配。')).toBeVisible()
  await members.getByRole('button', { name: '取消' }).click()
})

test('停用部门保留既有关联，新增分配只允许启用部门', async ({ page }) => {
  await page.goto('/system/departments')
  await page.getByRole('button', { name: '停用 客户运营' }).click()
  const confirm = page.getByRole('dialog', { name: '停用部门「客户运营」' })
  await confirm.getByRole('button', { name: '停用' }).click()
  await expect(page.getByText('已停用部门', { exact: true })).toBeVisible()

  // 既有停用部门关联保留（周亦舟属客户运营）
  await page.goto('/users')
  await expect(page.getByRole('row', { name: /周亦舟/ }).getByText('客户运营')).toBeVisible()

  // 新增分配到停用部门被拒（表单选项本身也不提供停用部门）
  const denied = await apiFetch(page, '/api/demo/users/4', {
    method: 'PATCH', body: { departmentId: 'dept-cs' },
  })
  expect(denied.status).toBe(400)
  expect(denied.body?.field).toBe('departmentId')

  // 停用部门的既有关联编辑其他字段仍可保存
  await page.getByRole('button', { name: '编辑 周亦舟' }).click()
  const edit = page.getByRole('dialog', { name: '编辑用户' })
  await expect(edit.getByRole('combobox', { name: '部门*' })).toHaveText('客户运营（已停用）')
  await edit.getByRole('textbox', { name: '备注' }).fill('停用部门保留关联')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()

  // 重新启用后可以正常分配
  await page.goto('/system/departments')
  await page.getByRole('button', { name: '启用 客户运营' }).click()
  await page.getByRole('dialog', { name: '启用部门「客户运营」' }).getByRole('button', { name: '启用' }).click()
  await expect(page.getByText('已启用部门', { exact: true })).toBeVisible()
  const allowed = await apiFetch(page, '/api/demo/users/4', {
    method: 'PATCH', body: { departmentId: 'dept-cs' },
  })
  expect(allowed.status).toBe(200)
})

test('用户列表的部门与角色显示名来自实际记录', async ({ page }) => {
  await page.goto('/system/departments')
  await page.getByRole('button', { name: '编辑 产品设计' }).click()
  const edit = page.getByRole('dialog', { name: '编辑部门' })
  await edit.getByRole('textbox', { name: '部门名称*' }).fill('产品设计一部')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()

  await page.goto('/users')
  const list = page.getByRole('region', { name: '用户列表' })
  const keyword = page.getByRole('form', { name: '用户筛选' }).getByRole('textbox', { name: '姓名或邮箱' })
  await keyword.fill('user01@example.com')
  await keyword.press('Enter')
  const row = list.getByRole('row', { name: /林知远/ })
  await expect(row.getByText('产品设计一部')).toBeVisible()
  await keyword.fill('user05@example.com')
  await keyword.press('Enter')
  const linked = list.getByRole('row', { name: /许南初/ })
  await expect(linked.getByText('普通员工')).toBeVisible()
})

test('旧本地数据缺少新字段时按名称映射兼容，可重新分配', async ({ page }) => {
  await page.goto('/users')
  // 先经真实写入让用户存储落盘（演示存储在首次写入前读取回退种子），
  // 再模拟 v1 旧本地数据：缺少 departmentId / roleIds，仅有部门名称
  await apiFetch(page, '/api/demo/users/1', { method: 'PATCH', body: { notes: '触发用户存储落盘' } })
  await page.evaluate(() => {
    const key = 'ai-admin:demo-users-v1'
    const rows = JSON.parse(window.localStorage.getItem(key) ?? '[]') as unknown[]
    rows.unshift({
      id: 'legacy-1',
      name: '旧数据用户',
      email: 'legacy@example.com',
      department: '工程研发',
      status: 'active',
      notes: 'v1 保留的备注',
      updatedAt: '2026-11-10T08:00:00.000Z',
    }, {
      id: 'legacy-2',
      name: '缺失部门用户',
      email: 'legacy2@example.com',
      department: '已不存在的部门',
      status: 'active',
      notes: '',
      updatedAt: '2026-11-10T07:00:00.000Z',
    })
    window.localStorage.setItem(key, JSON.stringify(rows))
  })
  await page.reload()

  const list = page.getByRole('region', { name: '用户列表' })
  const filters = page.getByRole('form', { name: '用户筛选' })
  await filters.getByRole('textbox', { name: '姓名或邮箱' }).fill('旧数据用户')
  await filters.getByRole('textbox', { name: '姓名或邮箱' }).press('Enter')
  const legacyRow = list.getByRole('row', { name: /旧数据用户/ })
  await expect(legacyRow.getByText('工程研发')).toBeVisible()
  await expect(legacyRow.getByText('未分配')).toBeVisible()

  await filters.getByRole('textbox', { name: '姓名或邮箱' }).fill('缺失部门用户')
  await filters.getByRole('textbox', { name: '姓名或邮箱' }).press('Enter')
  const missingRow = list.getByRole('row', { name: /缺失部门用户/ })
  await expect(missingRow.getByText('未分配')).toBeVisible()

  // 回退后可重新分配部门，其他既有字段与本地修改保留
  await page.getByRole('button', { name: '编辑 缺失部门用户' }).click()
  const edit = page.getByRole('dialog', { name: '编辑用户' })
  await edit.getByRole('combobox', { name: '部门*' }).click()
  await page.getByRole('option', { name: '工程研发' }).click()
  await edit.getByRole('textbox', { name: '备注' }).fill('重新分配完成')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await expect(list.getByRole('row', { name: /缺失部门用户/ }).getByText('工程研发')).toBeVisible()
})
