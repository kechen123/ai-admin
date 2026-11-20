import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test('类型列表与筛选，内置用户状态示例', async ({ page }) => {
  await page.goto('/system/dictionaries')
  const list = page.getByRole('region', { name: '字典类型列表' })
  const filters = page.getByRole('form', { name: '字典类型筛选' })
  await expect(list.getByText('共 2 个类型')).toBeVisible()
  await expect(list.getByRole('row', { name: /用户状态/ })).toBeVisible()
  await expect(list.getByRole('row', { name: /商品状态/ })).toBeVisible()

  const keyword = filters.getByRole('textbox', { name: '类型名称或编码' })
  await keyword.fill('product')
  await keyword.press('Enter')
  await expect(list.getByText('共 1 个类型')).toBeVisible()
  await expect(list.getByRole('row', { name: /商品状态/ })).toBeVisible()

  const items = await apiFetch(page, '/api/demo/dictionaries/dict-user-status/items')
  expect(items.status).toBe(200)
  expect(((items.body?.items ?? []) as { name: string }[]).map((item) => item.name)).toEqual(['启用', '停用'])
})

test('新增和编辑字典类型：全局唯一编码与启停', async ({ page }) => {
  await page.goto('/system/dictionaries')
  const addButton = page.getByRole('button', { name: '新增字典类型' })
  await addButton.click()
  const create = page.getByRole('dialog', { name: '新增字典类型' })
  const name = create.getByRole('textbox', { name: '类型名称*' })
  const code = create.getByRole('textbox', { name: '类型编码*' })
  await expect(name).toBeFocused()
  await create.getByRole('button', { name: '新增字典类型' }).click()
  await expect(create.getByText('类型名称须为 1–30 个字符。')).toBeVisible()

  await name.fill('验收字典')
  await code.fill('user-status')
  await create.getByRole('button', { name: '新增字典类型' }).click()
  await expect(create.getByText('该类型编码已被其他字典类型使用。')).toBeVisible()

  await code.fill('accept-dict')
  await create.getByRole('button', { name: '新增字典类型' }).click()
  await expect(create).toBeHidden()
  await expect(page.getByRole('row', { name: /验收字典/ })).toBeVisible()

  await page.getByRole('button', { name: '停用 验收字典' }).click()
  const confirm = page.getByRole('dialog', { name: '停用字典类型「验收字典」' })
  await confirm.getByRole('button', { name: '停用' }).click()
  await expect(page.getByText('已停用字典类型', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '启用 验收字典' })).toBeVisible()
})

test('字典项增改删与同类型内唯一约束', async ({ page }) => {
  await page.goto('/system/dictionaries')
  await page.getByRole('button', { name: '管理字典项 用户状态' }).click()
  const drawer = page.getByRole('dialog', { name: '用户状态字典项' })
  await expect(drawer.getByRole('row')).toHaveCount(3)
  await expect(drawer.getByRole('gridcell', { name: '启用', exact: true })).toBeVisible()

  // 同类型内项编码唯一
  await drawer.getByRole('button', { name: '新增字典项' }).click()
  const create = page.getByRole('dialog', { name: '新增字典项' })
  await create.getByRole('textbox', { name: '项编码*' }).fill('active')
  await create.getByRole('textbox', { name: '项名称*' }).fill('重复编码')
  await create.getByRole('textbox', { name: '项值*' }).fill('dup-code')
  await create.getByRole('textbox', { name: '排序值*' }).fill('30')
  await create.getByRole('button', { name: '新增字典项' }).click()
  await expect(create.getByText('项编码或项值在同一类型内已存在。')).toBeVisible()

  // 同类型内项值唯一
  await create.getByRole('textbox', { name: '项编码*' }).fill('new-code')
  await create.getByRole('textbox', { name: '项值*' }).fill('active')
  await create.getByRole('button', { name: '新增字典项' }).click()
  await expect(create.getByText('项编码或项值在同一类型内已存在。')).toBeVisible()

  await create.getByRole('textbox', { name: '项名称*' }).fill('新增')
  await create.getByRole('textbox', { name: '项值*' }).fill('new-value')
  await create.getByRole('textbox', { name: '排序值*' }).fill('5')
  await create.getByRole('button', { name: '新增字典项' }).click()
  await expect(create).toBeHidden()
  await expect(drawer.getByRole('gridcell', { name: '新增', exact: true })).toBeVisible()

  // 编辑字典项
  await drawer.getByRole('button', { name: '编辑 新增' }).click()
  const edit = page.getByRole('dialog', { name: '编辑字典项' })
  await edit.getByRole('textbox', { name: '项名称*' }).fill('新增改')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await expect(drawer.getByRole('gridcell', { name: '新增改', exact: true })).toBeVisible()

  // 启停与删除
  await drawer.getByRole('button', { name: '停用 新增改' }).click()
  await page.getByRole('dialog', { name: '停用字典项「新增改」' }).getByRole('button', { name: '停用' }).click()
  await expect(drawer.getByRole('button', { name: '启用 新增改' })).toBeVisible()
  await drawer.getByRole('button', { name: '删除 新增改' }).click()
  await page.getByRole('dialog', { name: '删除字典项' }).getByRole('button', { name: '删除' }).click()
  await expect(page.getByText('已删除字典项', { exact: true })).toBeVisible()
})

test('类型仍有项时拒绝删除并给出处理提示', async ({ page }) => {
  await page.goto('/system/dictionaries')
  const blocked = await apiFetch(page, '/api/demo/dictionaries/dict-product-status', { method: 'DELETE' })
  expect(blocked.status).toBe(409)
  expect(blocked.body?.message).toContain('请先删除或调整字典项')

  // 清空字典项后可删除
  const items = await apiFetch(page, '/api/demo/dictionaries/dict-product-status/items')
  for (const item of ((items.body?.items ?? []) as { id: string }[])) {
    expect((await apiFetch(page, `/api/demo/dictionaries/items/${item.id}`, { method: 'DELETE' })).status).toBe(200)
  }
  expect((await apiFetch(page, '/api/demo/dictionaries/dict-product-status', { method: 'DELETE' })).status).toBe(200)
  await page.reload()
  await expect(page.getByRole('row', { name: /商品状态/ })).toHaveCount(0)
})

test('消费查询独立授权，返回启用类型下启用且稳定排序的条目', async ({ page, context }) => {
  // 管理端调整排序与状态
  await page.goto('/system/dictionaries')
  await page.getByRole('button', { name: '管理字典项 用户状态' }).click()
  const drawer = page.getByRole('dialog', { name: '用户状态字典项' })
  await drawer.getByRole('button', { name: '编辑 启用' }).click()
  const edit = page.getByRole('dialog', { name: '编辑字典项' })
  await edit.getByRole('textbox', { name: '排序值*' }).fill('99')
  await edit.getByRole('button', { name: '保存修改' }).click()
  await expect(edit).toBeHidden()
  await drawer.getByRole('button', { name: '停用 停用' }).click()
  await page.getByRole('dialog', { name: '停用字典项「停用」' }).getByRole('button', { name: '停用' }).click()
  await expect(drawer.getByRole('button', { name: '启用 停用' })).toBeVisible()

  // 启用类型下启用条目、按排序值稳定排序
  const options = await apiFetch(page, '/api/demo/dictionaries/options?code=user-status')
  expect(options.status).toBe(200)
  expect(options.body?.options).toEqual([{ code: 'active', name: '启用', value: 'active' }])

  // 只读人员可消费选项（dictionaries:consume），但无字典管理权限
  const viewerPage = await context.newPage()
  await demoLogin(viewerPage, 'viewer')
  await viewerPage.goto('/')
  expect((await apiFetch(viewerPage, '/api/demo/dictionaries/options?code=user-status')).status).toBe(200)
  expect((await apiFetch(viewerPage, '/api/demo/dictionaries')).status).toBe(403)

  // 停用类型后消费查询返回空条目
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: '停用 用户状态' }).click()
  await page.getByRole('dialog', { name: '停用字典类型「用户状态」' }).getByRole('button', { name: '停用' }).click()
  await expect(page.getByText('已停用字典类型', { exact: true })).toBeVisible()
  const empty = await apiFetch(page, '/api/demo/dictionaries/options?code=user-status')
  expect(empty.status).toBe(200)
  expect(empty.body?.options).toEqual([])
})
