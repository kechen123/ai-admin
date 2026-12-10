/**
 * 截图验证脚本：启动真实浏览器，驱动页面并输出关键状态截图。
 *
 * 用法：
 *   node scripts/capture-screenshots.mjs          # 完整截图（需 MSW 可用：dev 或 demo 构建）
 *   node scripts/capture-screenshots.mjs minimal   # 仅首页与设计系统页（普通构建用）
 *   node scripts/capture-screenshots.mjs ui-polish # 三档桌面验证及四张新版截图
 *
 * 环境变量：
 *   BASE_URL  目标地址，默认 http://localhost:5173
 *   OUT_DIR   截图输出目录，默认 screenshots/local（ui-polish 使用其子目录）
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium, expect } from '@playwright/test'

const baseURL = process.env.BASE_URL ?? 'http://localhost:5173'
const uiPolish = process.argv[2] === 'ui-polish'
const outDir = path.resolve(process.env.OUT_DIR ?? (uiPolish ? 'screenshots/local/ui-polish' : 'screenshots/local'))
const minimal = process.argv[2] === 'minimal'

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await context.newPage()

const saved = []

/** 演示构建截图前以管理员演示账号登录（普通构建走无 MSW 模式，不需要登录） */
async function demoLogin(page) {
  await page.goto(`${baseURL}/`)
  await page.evaluate(() => window.sessionStorage.removeItem('ai-admin:demo-session'))
  await page.goto(`${baseURL}/login`)
  await page.getByRole('button', { name: '登录', exact: true }).waitFor()
  await page.getByRole('button', { name: /管理员/ }).click()
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await page.getByRole('button', { name: '账号菜单' }).waitFor()
}

/**
 * 截图。注意：应用外壳在 .admin-content 内部滚动，fullPage 只能取到视口高度，
 * 因此整页截图需要临时把视口加高（tall）。
 */
async function shoot(name, { fullPage = true, description, tall = false, settle = 0 } = {}) {
  if (settle > 0) await page.waitForTimeout(settle)
  const viewport = page.viewportSize()
  if (tall) await page.setViewportSize({ width: viewport.width, height: 3000 })
  const file = path.join(outDir, name)
  await page.screenshot({ path: file, fullPage })
  saved.push({
    name,
    description,
    url: page.url(),
    viewport: `${viewport.width}x${viewport.height}${tall ? '（整页 3000px 高视口）' : ''}`,
  })
  if (tall) await page.setViewportSize(viewport)
  console.log(`saved ${name}  <-  ${page.url()}`)
}

if (uiPolish) {
  const pages = [
    { path: '/', title: '后台工作台', file: 'home.png' },
    { path: '/design-system', title: '设计系统', file: 'design-system.png' },
    { path: '/users', title: '用户管理', file: 'users-list.png' },
  ]
  try {
    await demoLogin(page)
    for (const width of [1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 })
      for (const target of pages) {
        await page.goto(baseURL + target.path)
        await expect(page.getByRole('heading', { name: target.title, exact: true })).toBeVisible()
        if (target.path === '/design-system') {
          await expect(page.getByRole('grid').getByText('示例记录 001')).toBeVisible()
        }
        if (target.path === '/users') {
          await expect(page.getByRole('grid').getByText('user01@example.com', { exact: true })).toBeVisible()
        }
        const overflow = await page.locator('.admin-content').evaluate((element) => (
          element.scrollWidth - element.clientWidth
        ))
        expect(overflow, `${width}px ${target.path} 内容区横向溢出`).toBeLessThanOrEqual(1)
        if (width === 1440) {
          await page.screenshot({ path: path.join(outDir, target.file), animations: 'disabled' })
        }
      }
      await page.getByRole('button', { name: '收起侧栏' }).click()
      await expect(page.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '用户管理' }))
        .toHaveAttribute('aria-current', 'page')
      await page.getByRole('button', { name: '展开侧栏' }).click()
      const editButton = page.getByRole('button', { name: '编辑 林知远' })
      await editButton.click()
      const editor = page.getByRole('dialog', { name: '编辑用户' })
      const name = editor.getByRole('textbox', { name: '姓名*' })
      await expect(name).toHaveValue('林知远')
      await expect(name).toBeFocused()
      if (width === 1440) {
        await page.screenshot({
          path: path.join(outDir, 'users-edit-drawer.png'),
          animations: 'disabled',
        })
      }
      await page.keyboard.press('Escape')
      await expect(editor).toBeHidden()
      await expect(editButton).toBeFocused()
      console.log(`${width} × 900: 首页、设计系统、用户列表及编辑抽屉通过`)
    }
  } finally {
    await browser.close()
  }
  process.exit(0)
}

// ---------- 桌面 1440x900 ----------
if (!minimal) await demoLogin(page)
await page.goto(`${baseURL}/`)
await page.getByRole('heading', { name: '后台工作台' }).waitFor()
await shoot('desktop-home.png', { description: '首页（侧栏展开）' })

await page.goto(`${baseURL}/design-system`)
await page.getByRole('heading', { name: '设计系统' }).waitFor()
if (!minimal) {
  await page.getByRole('grid').getByText('示例记录 001').waitFor()
}
await shoot('desktop-design-system.png', {
  tall: true,
  description: '设计系统页全貌（含表格数据）',
})

if (!minimal) {
  // 折叠侧栏 + 悬浮提示
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await page.getByRole('button', { name: '展开侧栏' }).waitFor()
  await shoot('desktop-sidebar-collapsed.png', { description: '侧栏收起（仅图标）' })
  await page.getByRole('link', { name: '设计系统' }).hover()
  await page.getByRole('tooltip', { name: '设计系统' }).waitFor()
  await shoot('desktop-sidebar-tooltip.png', {
    fullPage: false,
    settle: 350,
    description: '收起后菜单名称提示',
  })
  await page.getByRole('button', { name: '展开侧栏' }).click()

  // 弹窗
  await page.getByRole('button', { name: '打开弹窗' }).click()
  await page.getByRole('dialog', { name: '演示弹窗' }).waitFor()
  await shoot('desktop-modal-open.png', {
    fullPage: false,
    settle: 400,
    description: '弹窗打开（浮层主题/阴影）',
  })
  await page.keyboard.press('Escape')
  await page.waitForTimeout(400)

  // 行操作详情抽屉
  await page.getByRole('grid').getByRole('button', { name: '详情' }).first().click()
  await page.getByRole('dialog').filter({ hasText: '记录详情' }).waitFor()
  await shoot('desktop-detail-drawer.png', {
    fullPage: false,
    settle: 400,
    description: '行操作打开记录详情抽屉',
  })
  await page.getByRole('dialog').getByRole('button', { name: '关闭' }).click()
  await page.waitForTimeout(400)

  // 键盘焦点样式
  await page.goto(`${baseURL}/`)
  await page.keyboard.press('Tab')
  await shoot('desktop-keyboard-focus.png', {
    fullPage: false,
    description: '键盘焦点样式（首个 Tab 焦点落在菜单链接）',
  })

  // 请求失败状态（可观察的失败/重试）
  await page.goto(`${baseURL}/design-system`)
  await page.getByRole('grid').waitFor()
  await page.getByRole('combobox', { name: '演示请求场景' }).click()
  await page.getByRole('option', { name: '请求失败' }).click()
  await page.getByText('示例请求失败，无法加载演示数据。').waitFor()
  await shoot('desktop-request-error.png', {
    fullPage: false,
    settle: 300,
    description: '示例请求失败态与重试入口',
  })
}

// ---------- 窄窗口 820x760 ----------
await page.setViewportSize({ width: 820, height: 760 })
await page.goto(`${baseURL}/`)
await page.getByRole('heading', { name: '后台工作台' }).waitFor()
await shoot('narrow-home.png', { description: '窄窗口首页' })

await page.goto(`${baseURL}/design-system`)
await page.getByRole('heading', { name: '设计系统' }).waitFor()
if (!minimal) {
  await page.getByRole('grid').getByText('示例记录 001').waitFor()
}
await shoot('narrow-design-system.png', {
  tall: true,
  description: '窄窗口设计系统页（宽表格应在容器内横向滚动）',
})

if (!minimal) {
  await page.getByRole('button', { name: '收起侧栏' }).click()
  await page.getByRole('button', { name: '展开侧栏' }).waitFor()
  await shoot('narrow-sidebar-collapsed.png', { description: '窄窗口侧栏收起' })
}

await browser.close()

console.log('\n=== 截图清单 ===')
for (const item of saved) {
  console.log(
    `${item.name}\n  说明: ${item.description}\n  地址: ${item.url}\n  视口: ${item.viewport}`,
  )
}
