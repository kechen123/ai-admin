/**
 * Stage 2.1 截图：登录、分组导航、三身份差异、角色授权、部门树、用户关联、菜单、字典项与日志详情。
 *
 * 用法：
 *   node scripts/capture-stage-2-1.mjs        # 需 dev 或演示构建（BASE_URL，默认 http://localhost:5173）
 *
 * 环境变量：
 *   BASE_URL  目标地址，默认 http://localhost:5173
 *   OUT_DIR   输出目录，默认 screenshots/local/stage-2.1
 */
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { chromium, expect } from '@playwright/test'

const baseURL = process.env.BASE_URL ?? 'http://localhost:5173'
const outDir = path.resolve(process.env.OUT_DIR ?? 'screenshots/local/stage-2.1')

await mkdir(outDir, { recursive: true })

const browser = await chromium.launch()
const saved = []

async function shoot(page, name, { description, fullPage = false, settle = 300 } = {}) {
  if (settle > 0) await page.waitForTimeout(settle)
  const viewport = page.viewportSize()
  const file = path.join(outDir, name)
  await page.screenshot({ path: file, fullPage, animations: 'disabled' })
  saved.push({ name, description, url: page.url(), viewport: `${viewport.width}x${viewport.height}` })
  console.log(`saved ${name}  <-  ${page.url()}`)
}

async function demoLogin(page, role) {
  await page.goto(`${baseURL}/login`)
  await page.getByRole('button', { name: '登录', exact: true }).waitFor()
  await page.getByRole('button', { name: new RegExp(role) }).click()
  await page.getByRole('button', { name: '登录', exact: true }).click()
  await page.getByRole('button', { name: '账号菜单' }).waitFor()
}

const adminContext = await browser.newContext({ viewport: { width: 1440, height: 900 } })
const page = await adminContext.newPage()

// 登录页（演示账号入口）
await page.goto(`${baseURL}/login`)
await expect(page.getByRole('heading', { name: '登录后台工作台' })).toBeVisible()
await shoot(page, 'login.png', { description: '登录页：演示账号快速填入入口（1440×900）', settle: 500 })

// 管理员分组导航（首页）
await demoLogin(page, '管理员')
await page.goto(`${baseURL}/`)
const navigation = page.getByRole('navigation', { name: '主导航' })
await expect(navigation.getByRole('button', { name: '业务管理' })).toBeVisible()
await expect(navigation.getByRole('button', { name: '系统管理' })).toBeVisible()
await shoot(page, 'admin-nav.png', { description: '管理员登录后首页：侧栏业务管理 / 系统管理分组导航（1440×900）', settle: 500 })

// 角色权限配置
await page.goto(`${baseURL}/system/roles`)
await page.getByRole('button', { name: '配置权限 普通员工' }).click()
await expect(page.getByRole('dialog', { name: '配置「普通员工」的权限' })).toBeVisible()
await shoot(page, 'role-permissions.png', { description: '角色管理：按模块配置权限抽屉（1440×900）', settle: 500 })
await page.keyboard.press('Escape')

// 部门树
await page.goto(`${baseURL}/system/departments`)
await expect(page.getByRole('tree', { name: '部门树' })).toBeVisible()
await shoot(page, 'department-tree.png', { description: '部门管理：左侧部门树 + 右侧列表（1440×900）', settle: 500 })

// 用户关联（部门与角色）
await page.goto(`${baseURL}/users`)
await page.getByRole('button', { name: '编辑 林知远' }).click()
const userEditor = page.getByRole('dialog', { name: '编辑用户' })
await expect(userEditor).toBeVisible()
await shoot(page, 'user-associations.png', { description: '用户管理：编辑抽屉中的部门与角色关联（1440×900）', settle: 500 })
await page.keyboard.press('Escape')

// 菜单管理与侧栏菜单树
await page.goto(`${baseURL}/system/menus`)
await expect(page.getByRole('region', { name: '菜单列表' })).toBeVisible()
await shoot(page, 'menus.png', { description: '菜单管理：分组 / 页面链接配置，侧栏读取同一份菜单树（1440×900）', settle: 500 })

// 字典项
await page.goto(`${baseURL}/system/dictionaries`)
await page.getByRole('button', { name: '管理字典项 用户状态' }).click()
await expect(page.getByRole('dialog', { name: '用户状态字典项' })).toBeVisible()
await shoot(page, 'dictionary-items.png', { description: '数据字典：「用户状态」字典项管理抽屉（1440×900）', settle: 500 })
await page.keyboard.press('Escape')

// 日志详情
await page.goto(`${baseURL}/system/operation-logs`)
await page.getByRole('button', { name: /^查看日志详情 / }).first().click()
await expect(page.getByRole('dialog', { name: '日志详情' })).toBeVisible()
await shoot(page, 'log-detail.png', { description: '操作日志：详情抽屉（安全摘要字段）（1440×900）', settle: 500 })
await page.keyboard.press('Escape')

await adminContext.close()

// 员工与只读导航差异
for (const [role, file, description] of [
  ['普通员工', 'staff-nav.png', '普通员工导航：可查看用户 / 商品 / 分类并编辑商品（1440×900）'],
  ['只读人员', 'viewer-nav.png', '只读人员导航：仅商品 / 分类 / 设计系统入口（1440×900）'],
]) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const tab = await context.newPage()
  await demoLogin(tab, role)
  await tab.goto(`${baseURL}/`)
  // 等待侧栏菜单数据渲染完成再截图
  await expect(tab.getByRole('navigation', { name: '主导航' }).getByRole('link', { name: '首页' })).toBeVisible()
  await shoot(tab, file, { description, settle: 500 })
  await context.close()
}

await browser.close()

console.log('\n=== Stage 2.1 截图清单 ===')
for (const item of saved) {
  console.log(`${item.name}\n  说明: ${item.description}\n  地址: ${item.url}\n  视口: ${item.viewport}`)
}
