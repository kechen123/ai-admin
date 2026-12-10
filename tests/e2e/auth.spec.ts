import { expect, test } from '@playwright/test'
import { demoLogin, expireDemoSessions } from './auth'

test('未登录进入后台跳到登录页，登录后恢复站内路径、查询参数和锚点', async ({ page }) => {
  await page.goto('/products?keyword=HOME#stock')
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await expect(page.getByRole('heading', { name: '登录后台工作台' })).toBeVisible()
  await expect(page.getByText(/登录后将返回/)).toBeVisible()

  await page.getByRole('button', { name: /管理员/ }).click()
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page).toHaveURL('/products?keyword=HOME#stock')
  await expect(page.getByRole('heading', { name: '商品管理' })).toBeVisible()
})

test('演示账号入口可快速填入，账号或密码错误给出失败反馈', async ({ page }) => {
  await page.goto('/login')
  const account = page.getByRole('textbox', { name: '账号*' })
  const password = page.getByRole('textbox', { name: '密码*' })
  await page.getByRole('button', { name: /只读人员/ }).click()
  await expect(account).toHaveValue('viewer')
  await expect(password).toHaveValue('viewer-demo')
  await password.fill('wrong-password')
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByText('账号或密码错误。')).toBeVisible()
  await expect(account).toHaveValue('viewer')

  await page.getByRole('button', { name: /普通员工/ }).click()
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await expect(page.getByRole('heading', { name: '后台工作台' })).toBeVisible()
  // 只读人员默认可查看商品和分类；普通员工可查看用户
  await expect(page.getByRole('link', { name: '查看用户管理' })).toBeVisible()
})

test('退出后回到登录页，未登录访问站内地址会再次跳转', async ({ page }) => {
  await demoLogin(page, 'admin')
  await page.goto('/users')
  await expect(page.getByRole('heading', { name: '用户管理' })).toBeVisible()
  await page.getByRole('button', { name: '账号菜单' }).click()
  await page.getByRole('menuitem', { name: '退出', exact: true }).click()
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await page.goto('/users')
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('button', { name: '登录', exact: true })).toBeVisible()
})

test('刷新后从 Mock 恢复会话，顶栏显示当前账号', async ({ page }) => {
  await demoLogin(page, 'admin')
  await page.goto('/users')
  await expect(page.locator('.admin-topbar__user')).toHaveText('陈若宁')
  await page.reload()
  await expect(page.getByRole('heading', { name: '用户管理' })).toBeVisible()
  await expect(page.locator('.admin-topbar__user')).toHaveText('陈若宁')
  await expect(page.getByRole('button', { name: '账号菜单' })).toBeVisible()
})

test('会话过期后恢复被拒，提示重新登录', async ({ page }) => {
  await demoLogin(page, 'admin')
  await page.goto('/users')
  // 等会话在页面内建立完成，再篡改过期时间
  await expect(page.locator('.admin-topbar__user')).toHaveText('陈若宁')
  await expireDemoSessions(page)
  // 通过会话刷新通知触发重新校验（与撤权刷新同一条路径）
  await page.evaluate(() => window.dispatchEvent(new CustomEvent('ai-admin:session-changed')))
  await expect(page).toHaveURL(/\/login\?redirect=/)
  await expect(page.getByText('演示会话已过期，请重新登录。')).toBeVisible()
  // 过期退出后刷新不会再恢复会话
  await page.reload()
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('button', { name: '登录', exact: true })).toBeVisible()
})

test('拒绝外部、协议相对和循环回跳目标', async ({ page }) => {
  await demoLogin(page, 'admin')
  for (const target of ['https://evil.example/x', '//evil.example/x', '/login?redirect=/users', '/users\\..\\evil']) {
    await page.goto(`/login?redirect=${encodeURIComponent(target)}`)
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('heading', { name: '后台工作台' })).toBeVisible()
  }
  const legal = '/products?keyword=HOME#stock'
  await page.goto(`/login?redirect=${encodeURIComponent(legal)}`)
  await expect(page).toHaveURL(legal)
})

test('会话标识只保存在当前标签页，密码不进入存储', async ({ page }) => {
  await demoLogin(page, 'admin')
  await page.goto('/')
  const stored = await page.evaluate(() => ({
    token: window.sessionStorage.getItem('ai-admin:demo-session'),
    localHasToken: Object.keys(window.localStorage).includes('ai-admin:demo-session'),
    localText: JSON.stringify(window.localStorage),
    sessionText: JSON.stringify(window.sessionStorage),
  }))
  expect(stored.token).toBeTruthy()
  expect(stored.localHasToken).toBe(false)
  expect(stored.localText).not.toContain('admin-demo')
  expect(stored.sessionText).not.toContain('admin-demo')
})

test('无会话调用业务接口返回 401', async ({ page }) => {
  await page.goto('/login')
  await page.getByRole('button', { name: '登录', exact: true }).waitFor()
  const status = await page.evaluate(async () => (await fetch('/api/demo/users')).status)
  expect(status).toBe(401)
})

test('Mock 启动失败时登录页给出明确反馈', async ({ page }) => {
  await page.addInitScript(() => {
    ServiceWorkerContainer.prototype.register = () =>
      Promise.reject(new Error('模拟浏览器禁止注册 Service Worker'))
  })
  await page.goto('/login')
  await expect(page.getByText('演示数据服务启动失败。', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: '刷新页面' })).toBeVisible()
})
