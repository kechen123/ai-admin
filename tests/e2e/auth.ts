import type { Page } from '@playwright/test'

export type DemoRole = 'admin' | 'staff' | 'viewer'

const demoCredentials: Record<DemoRole, { account: string; password: string }> = {
  admin: { account: 'admin', password: 'admin-demo' },
  staff: { account: 'staff', password: 'staff-demo' },
  viewer: { account: 'viewer', password: 'viewer-demo' },
}

/**
 * 以演示账号建立会话（调用真实 MSW 登录端点，会话标识只存在当前标签页）。
 * 业务回归用例统一通过这里接入登录；登录流程本身用例使用未登录上下文。
 */
export async function demoLogin(page: Page, role: DemoRole = 'admin') {
  // 先清除既有会话标识（已登录时 /login 会自动离开），保证稳定进入登录页
  await page.goto('/')
  await page.evaluate(() => window.sessionStorage.removeItem('ai-admin:demo-session'))
  await page.goto('/login')
  // 登录表单出现表示演示数据服务已就绪，再发起登录请求
  await page.getByRole('button', { name: '登录', exact: true }).waitFor()
  const result = await page.evaluate(async (credentials) => {
    // 演示拦截尚未接管请求时（响应不是 JSON）稍候重试；业务性失败直接返回
    let last = ''
    for (let attempt = 0; attempt < 40; attempt += 1) {
      let response: Response
      try {
        response = await fetch('/api/demo/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(credentials),
        })
      } catch (error) {
        last = `fetch 异常：${error instanceof Error ? error.message : String(error)}`
        await new Promise((resolve) => setTimeout(resolve, 250))
        continue
      }
      const text = await response.text().catch(() => '')
      let data: { token?: string; message?: string } | null = null
      try {
        data = JSON.parse(text) as { token?: string; message?: string }
      } catch {
        data = null
      }
      if (response.ok && data?.token) {
        window.sessionStorage.setItem('ai-admin:demo-session', data.token)
        return { ok: true as const, status: response.status, message: '' }
      }
      if (!data?.message) {
        last = `HTTP ${response.status} 非 JSON 响应：${text.slice(0, 60)}`
        await new Promise((resolve) => setTimeout(resolve, 250))
        continue
      }
      return { ok: false as const, status: response.status, message: data.message }
    }
    return { ok: false as const, status: 0, message: `演示登录超时（${last}）` }
  }, demoCredentials[role])
  if (!result.ok) throw new Error(`演示登录失败（${role}）：HTTP ${result.status} ${result.message ?? ''}`)
}

/**
 * 以当前页面的演示会话向真实 MSW 端点发请求。
 * 会话标识从页面的 sessionStorage 取得，避免把任何标识写入测试产物。
 * 先等待演示数据服务就绪（已登录外壳或登录表单出现），避免请求落到真实网络。
 */
export async function apiFetch(
  page: Page,
  input: string,
  init?: { method?: string; body?: unknown },
): Promise<{ status: number; body: (Record<string, unknown> & { message?: string }) | null }> {
  await Promise.race([
    page.getByRole('button', { name: '账号菜单' }).waitFor({ timeout: 15_000 }),
    page.getByRole('button', { name: '登录', exact: true }).waitFor({ timeout: 15_000 }),
  ])
  return page.evaluate(async ({ input, init }) => {
    const headers: Record<string, string> = {}
    const token = window.sessionStorage.getItem('ai-admin:demo-session')
    if (token) headers['X-Demo-Session'] = token
    if (init?.body !== undefined) headers['Content-Type'] = 'application/json'
    // 演示拦截尚未接管请求时（响应不是 JSON）稍候重试
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const response = await fetch(input, {
        method: init?.method ?? 'GET',
        headers,
        ...(init?.body === undefined ? {} : { body: JSON.stringify(init.body) }),
      })
      const body = await response.json().catch(() => null) as (Record<string, unknown> & { message?: string }) | null
      // Mock 响应恒为 JSON；解析失败视为真实网络回退，稍候重试
      if (body !== null) return { status: response.status, body }
      await new Promise((resolve) => setTimeout(resolve, 250))
    }
    return { status: 0, body: null }
  }, { input, init })
}

/** 把 Mock 侧会话记录的有效期改到过去，用于验证过期恢复与主动退出 */
export async function expireDemoSessions(page: Page) {
  await page.evaluate(() => {
    const raw = window.localStorage.getItem('ai-admin:demo-sessions-v1')
    if (!raw) return
    const rows = JSON.parse(raw) as { expiresAt: string }[]
    const past = new Date(Date.now() - 60_000).toISOString()
    window.localStorage.setItem(
      'ai-admin:demo-sessions-v1',
      JSON.stringify(rows.map((row) => ({ ...row, expiresAt: past }))),
    )
  })
}
