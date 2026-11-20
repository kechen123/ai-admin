import { defineConfig, devices } from '@playwright/test'

/**
 * 两套运行目标：
 * - 默认：Vite 开发服务（MSW 默认启用）
 * - PW_DEMO=1：演示构建（vite build --mode demo）+ 预览服务
 */
const isDemoRun = process.env.PW_DEMO === '1'
const baseURL = isDemoRun ? 'http://localhost:4173' : 'http://localhost:5173'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  // 会话与演示拦截初始化后，高并行下整页加载更重，放宽单用例超时
  timeout: 60_000,
  reporter: [['list'], ['html', { open: 'never' }]],
  globalSetup: isDemoRun ? undefined : './tests/e2e/warmupDevServer.ts',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  /* 每个用例默认运行在独立的浏览器上下文中 */
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: isDemoRun
    ? {
        command: 'npm run build:demo && npm run preview -- --port 4173 --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
        timeout: 240_000,
      }
    : {
        command: 'npm run dev -- --port 5173 --strictPort',
        url: baseURL,
        reuseExistingServer: !process.env.CI,
      },
})
