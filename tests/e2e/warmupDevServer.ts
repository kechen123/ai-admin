import { chromium } from '@playwright/test'
import type { FullConfig } from '@playwright/test'

export default async function warmupDevServer(config: FullConfig) {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({ baseURL: config.projects[0].use.baseURL })
    // Vite 能返回 HTML 时，首次源码转换和演示数据初始化可能尚未完成。
    await page.goto('/categories', { timeout: 120_000 })
    await page.getByRole('tree', { name: '分类树' }).waitFor({ timeout: 120_000 })
  } finally {
    await browser.close()
  }
}
