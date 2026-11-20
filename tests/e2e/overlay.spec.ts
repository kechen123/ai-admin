import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

test.describe('浮层：弹窗与抽屉', () => {
  test.beforeEach(async ({ page }) => {
    await demoLogin(page, 'admin')
  })

  test('弹窗可确认、可取消，关闭后焦点回到触发按钮', async ({ page }) => {
    await page.goto('/design-system')
    const opener = page.getByRole('button', { name: '打开弹窗' })

    // 取消
    await opener.click()
    const dialog = page.getByRole('dialog', { name: '演示弹窗' })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: '取消' }).click()
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()

    // 确认（演示反馈）
    await opener.click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: '确认' }).click()
    await expect(page.getByText('已确认（演示）')).toBeVisible()
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()

    // 右上角关闭按钮
    await opener.click()
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: '关闭' }).click()
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('弹窗支持键盘 Esc 关闭，关闭后焦点恢复', async ({ page }) => {
    await page.goto('/design-system')
    const opener = page.getByRole('button', { name: '打开弹窗' })

    await opener.click()
    await expect(page.getByRole('dialog', { name: '演示弹窗' })).toBeVisible()

    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog', { name: '演示弹窗' })).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('抽屉可打开与关闭，关闭后焦点回到触发按钮', async ({ page }) => {
    await page.goto('/design-system')
    const opener = page.getByRole('button', { name: '打开抽屉' })

    await opener.click()
    const dialog = page.getByRole('dialog', { name: '演示抽屉' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('适合承载单条记录的详情')

    await dialog.getByRole('button', { name: '关闭' }).click()
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })

  test('用键盘打开抽屉时焦点进入抽屉，Esc 关闭后恢复焦点', async ({ page }) => {
    await page.goto('/design-system')
    const opener = page.getByRole('button', { name: '打开抽屉' })
    const dialog = page.getByRole('dialog', { name: '演示抽屉' })

    await opener.press('Enter')
    await expect(dialog.getByRole('button', { name: '关闭' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(opener).toBeFocused()
  })
})
