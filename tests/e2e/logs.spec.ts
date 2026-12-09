import { expect, test } from '@playwright/test'
import { apiFetch, demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page, 'admin')
})

test('真实写操作产生成功与失败记录，且只含安全摘要', async ({ page }) => {
  await page.goto('/users')
  // 成功写入（新增用户）与被拒绝的写入（邮箱冲突）各产生一条记录
  const created = await apiFetch(page, '/api/demo/users', {
    method: 'POST',
    body: { name: '日志验收', email: 'log-check@example.com', departmentId: 'dept-design', status: 'active', notes: '不入日志的备注', roleIds: [] },
  })
  expect(created.status).toBe(201)
  const rejected = await apiFetch(page, '/api/demo/users', {
    method: 'POST',
    body: { name: '日志重复', email: 'log-check@example.com', departmentId: 'dept-design', status: 'active', notes: '', roleIds: [] },
  })
  expect(rejected.status).toBe(409)

  await page.goto('/system/operation-logs')
  const list = page.getByRole('region', { name: '日志列表' })
  const successRow = list.getByRole('row', { name: /日志验收/ })
  await expect(successRow).toContainText('新增')
  await expect(successRow).toContainText('成功')
  await expect(successRow).toContainText('陈若宁')
  const failureRow = list.getByRole('row', { name: /日志重复/ })
  await expect(failureRow).toContainText('失败')
  await expect(failureRow).toContainText('该邮箱已被其他用户使用。')

  // 只保存摘要：不出现邮箱、备注等原始字段
  await expect(list).not.toContainText('log-check@example.com')
  await expect(list).not.toContainText('不入日志的备注')
})

test('按关键字、操作类型和时间范围筛选', async ({ page }) => {
  await page.goto('/system/operation-logs')
  const filters = page.getByRole('form', { name: '日志筛选' })

  await filters.getByRole('textbox', { name: '操作人、对象或描述' }).fill('全部用户')
  await filters.getByRole('button', { name: '搜索' }).click()
  const list = page.getByRole('region', { name: '日志列表' })
  await expect(list.getByRole('row', { name: /全部用户/ })).toBeVisible()
  await expect(list.getByRole('row')).toHaveCount(2)

  await filters.getByRole('button', { name: '重置' }).click()
  await filters.getByRole('combobox', { name: '操作类型' }).click()
  await page.getByRole('option', { name: '恢复演示数据' }).click()
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(list.getByRole('row', { name: /全部用户/ })).toBeVisible()

  await filters.getByRole('button', { name: '重置' }).click()
  await filters.getByRole('textbox', { name: '开始日期' }).fill('2026-11-18')
  await filters.getByRole('textbox', { name: '结束日期' }).fill('2026-11-18')
  await filters.getByRole('button', { name: '搜索' }).click()
  await expect(page).toHaveURL(/\?from=2026-11-18&to=2026-11-18$/)
  await expect(list.getByRole('row', { name: /验收示例/ })).toBeVisible()
  await expect(list.getByRole('row', { name: /商品/ })).toHaveCount(0)

  await filters.getByRole('button', { name: '重置' }).click()
  await expect(list.getByRole('row', { name: /批量操作/ })).toBeVisible()
})

test('并行写入不丢记录，分页与详情抽屉可用', async ({ page }) => {
  // 并行写入若干条更新记录（覆盖并发追加），日志总条数精确一致
  const results = await Promise.all(Array.from({ length: 10 }, (_unused, index) =>
    apiFetch(page, `/api/demo/users/${index + 5}`, {
      method: 'PATCH', body: { notes: `并行写入 ${index}` },
    })))
  expect(results.map((result) => result.status)).toEqual(Array.from({ length: 10 }, () => 200))

  await page.goto('/system/operation-logs')
  const list = page.getByRole('region', { name: '日志列表' })
  const total = await apiFetch(page, '/api/demo/operation-logs?pageSize=10')
  expect(total.status).toBe(200)
  const expected = total.body?.total as number
  expect(expected).toBeGreaterThanOrEqual(16)
  await expect(list.getByText(`共 ${expected} 条记录`)).toBeVisible()

  await list.getByRole('button', { name: 'Page 2' }).click()
  await expect(list.getByRole('row')).toHaveCount(expected - 10 + 1)

  await list.getByRole('button', { name: /^查看日志详情 / }).first().click()
  const drawer = page.getByRole('dialog', { name: '日志详情' })
  await expect(drawer.getByText('操作人')).toBeVisible()
  await expect(drawer.getByText('模块')).toBeVisible()
  await expect(drawer.getByText('操作类型')).toBeVisible()
  await expect(drawer.getByText('对象')).toBeVisible()
  await expect(drawer.getByText('结果')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
})

test('日志读取不产生日志，被拒绝的写请求不产生成功记录', async ({ page, context }) => {
  const before = await apiFetch(page, '/api/demo/operation-logs?pageSize=10')
  expect(before.status).toBe(200)
  const beforeTotal = before.body?.total as number

  // 只读人员没有用户创建权限：拒绝的请求只留下失败记录，无业务写入与成功记录
  const viewerPage = await context.newPage()
  await demoLogin(viewerPage, 'viewer')
  await viewerPage.goto('/')
  const denied = await apiFetch(viewerPage, '/api/demo/users', {
    method: 'POST',
    body: { name: '越权日志', email: 'denied-log@example.com', departmentId: 'dept-design', status: 'active', notes: '', roleIds: [] },
  })
  expect(denied.status).toBe(403)

  const after = await apiFetch(page, '/api/demo/operation-logs?pageSize=10')
  expect(after.body?.total).toBe(beforeTotal + 1)
  const rows = after.body?.rows as { operator: string; result: string; detail: string; target: string }[]
  expect(rows[0].operator).toBe('宋清禾')
  expect(rows[0].result).toBe('failure')
  expect(rows[0].detail).toContain('权限不足')
  expect(rows[0].target).toBe('')

  // 日志读取不产生新记录
  expect((await apiFetch(page, '/api/demo/operation-logs?pageSize=10')).body?.total).toBe(beforeTotal + 1)

  // 数据未变
  const users = await apiFetch(page, '/api/demo/users?pageSize=20')
  expect(users.body?.total).toBe(26)
  expect(JSON.stringify(users.body?.rows)).not.toContain('越权日志')
})
