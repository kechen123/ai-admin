import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

/** 校验错误提示（Semi Form 渲染的错误文案，与占位文案区分定位） */
const fieldError = (page: import('@playwright/test').Page, text: string) =>
  page.locator('.semi-form-field-error-message').filter({ hasText: text })

test.describe('示例表单', () => {
  test.beforeEach(async ({ page }) => {
    await demoLogin(page, 'admin')
  })

  test('空提交显示必填错误提示', async ({ page }) => {
    await page.goto('/design-system')
    await page.getByRole('button', { name: '提交' }).click()

    await expect(fieldError(page, '请输入名称')).toBeVisible()
    await expect(fieldError(page, '请选择负责人')).toBeVisible()
    await expect(fieldError(page, '请输入邮箱')).toBeVisible()
  })

  test('非法邮箱提示格式错误，修正后提交成功', async ({ page }) => {
    await page.goto('/design-system')

    await page.getByRole('textbox', { name: '名称*' }).fill('演示名称')
    await page.getByRole('combobox', { name: '负责人*' }).click()
    await page.getByRole('option', { name: '负责人甲' }).click()
    await page.getByRole('textbox', { name: '邮箱*' }).fill('not-an-email')

    await page.getByRole('button', { name: '提交' }).click()
    await expect(fieldError(page, '请输入有效的邮箱地址')).toBeVisible()

    await page.getByRole('textbox', { name: '邮箱*' }).fill('demo@example.com')
    await expect(fieldError(page, '请输入有效的邮箱地址')).toBeHidden()
    await page.getByRole('button', { name: '提交' }).click()
    await expect(page.getByRole('region', { name: '表单' }).getByRole('status')).toHaveText(
      '已提交 1 次（仅演示）',
    )
  })

  test('重置清空字段与错误状态', async ({ page }) => {
    await page.goto('/design-system')

    await page.getByRole('button', { name: '提交' }).click()
    await expect(fieldError(page, '请输入名称')).toBeVisible()

    await page.getByRole('button', { name: '重置' }).click()
    await expect(page.getByRole('textbox', { name: '名称*' })).toHaveValue('')
    await expect(page.getByRole('textbox', { name: '邮箱*' })).toHaveValue('')
    await expect(fieldError(page, '请输入名称')).toBeHidden()
    await expect(fieldError(page, '请输入邮箱')).toBeHidden()
  })
})
