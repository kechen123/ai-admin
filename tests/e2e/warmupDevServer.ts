import { chromium } from '@playwright/test'
import type { FullConfig } from '@playwright/test'
import { demoLogin } from './auth'

export default async function warmupDevServer(config: FullConfig) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ baseURL: config.projects[0].use.baseURL })
    // 首次源码转换可能较慢，放宽预热超时
    page.setDefaultTimeout(120_000)
    page.setDefaultNavigationTimeout(120_000)
    await demoLogin(page, 'admin')
    await page.goto('/categories', { timeout: 120_000 })
    await page.getByRole('tree', { name: '分类树' }).waitFor({ timeout: 120_000 })
  } finally {
    await browser.close()
  }
}
