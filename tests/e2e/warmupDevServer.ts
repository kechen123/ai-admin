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
    await page.goto('/')
    const navigation = page.getByRole('navigation', { name: '主导航' })
    await navigation.getByRole('link', { name: '商品管理' }).waitFor()
    // 业务路由按需加载。预热各可见入口，避免并行用例共享开发服务时重复触发首次转换。
    const links = await navigation.getByRole('link').evaluateAll((entries) => entries.map((entry) => entry.getAttribute('href')))
    for (const link of links) {
      if (link && link !== '/') {
        await page.goto(link)
        await page.getByRole('main').getByRole('heading', { level: 1 }).first().waitFor()
      }
    }
  } finally {
    await browser.close()
  }
}
