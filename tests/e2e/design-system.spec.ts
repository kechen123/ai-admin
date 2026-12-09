import { expect, test } from '@playwright/test'
import { demoLogin } from './auth'

test.beforeEach(async ({ page }) => {
  await demoLogin(page)
  await page.goto('/design-system')
})

test('上传支持键盘选文件、移除、拖拽和校验', async ({ page }) => {
  const upload = page.getByRole('group', { name: '文件上传' })
  const trigger = upload.getByRole('button', { name: /点击选择或拖拽文件/ })
  const chooserReady = page.waitForEvent('filechooser')
  await trigger.press('Enter')
  const chooser = await chooserReady
  await chooser.setFiles('src/pages/design-system/assets/coffee-on-white.jpg')
  await expect(upload.getByRole('status')).toHaveText('已读取 coffee-on-white.jpg')
  const fileList = upload.getByRole('list', { name: 'file list' })
  const file = fileList.getByRole('listitem').filter({ hasText: 'coffee-on-white.jpg' })
  await file.getByRole('button', { name: /close|删除|移除/i }).click()
  await expect(file).toHaveCount(0)

  const dataTransfer = await page.evaluateHandle(() => {
    const transfer = new DataTransfer()
    transfer.items.add(new File(['%PDF-1.4'], '示例附件.pdf', { type: 'application/pdf' }))
    return transfer
  })
  await trigger.dispatchEvent('drop', { dataTransfer })
  await expect(upload.getByRole('status')).toHaveText('已读取 示例附件.pdf')
  await dataTransfer.dispose()

  const fileInput = upload.locator('input[type=file][multiple]')
  await fileInput.setInputFiles({
    name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('Unsupported'),
  })
  await expect(upload.getByText('文件格式不支持，请选择 JPG、PNG、WebP 或 PDF。')).toBeVisible()
  await expect(fileList.getByText('notes.txt')).toHaveCount(0)

  await fileInput.setInputFiles({
    name: 'large.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(5 * 1024 * 1024 + 1),
  })
  await expect(upload.getByText('文件超过 5 MB，请缩小后重试。')).toBeVisible()
})

test('图片示例可放大、切换、关闭并显示加载失败占位', async ({ page }) => {
  const gallery = page.getByRole('group', { name: '图片预览' })
  await expect(gallery.getByText('图片加载失败')).toBeVisible()
  const trigger = gallery.getByRole('button', { name: '预览白底咖啡杯' })
  await trigger.press('Enter')
  const firstTitle = page.getByText('白底咖啡杯', { exact: true })
  await expect(firstTitle).toBeVisible()
  await expect(page.getByRole('button', { name: '关闭图片预览' })).toBeFocused()
  const previewImage = page.getByRole('img', { name: 'previewImag' })
  await expect.poll(async () => (await previewImage.boundingBox())?.width ?? 0).toBeGreaterThan(300)

  await page.keyboard.press('ArrowRight')
  const secondTitle = page.getByText('深色桌面的咖啡与铅笔', { exact: true })
  await expect(secondTitle).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(secondTitle).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('常用组件分区可定位，选择、页签和加载状态可操作', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 900 })
  const categories = page.getByRole('navigation', { name: '组件分类' })
  await categories.getByRole('link', { name: '导航与层级' }).click()
  await expect(page).toHaveURL(/#ds-navigation-title$/)
  const navigation = page.getByRole('region', { name: '导航与层级' })
  await navigation.getByRole('tab', { name: '操作记录' }).click()
  await expect(navigation.getByText('录入初始库存 24 件。')).toBeVisible()
  await navigation.getByRole('button', { name: '下一步' }).click()
  await expect(navigation.getByRole('button', { name: '下一步' })).toBeDisabled()

  const inputs = page.getByRole('region', { name: '输入' })
  await inputs.getByRole('checkbox', { name: '邮件' }).press('Space')
  await expect(inputs.getByRole('checkbox', { name: '邮件' })).toBeChecked()

  const feedback = page.getByRole('region', { name: '状态与反馈' })
  await feedback.getByRole('button', { name: '演示加载' }).click()
  await expect(feedback.getByText('最近导入了一批商品。')).toBeHidden()
  await feedback.getByRole('button', { name: '结束加载' }).click()
  await expect(feedback.getByText('最近导入了一批商品。')).toBeVisible()

  const content = page.getByRole('main')
  expect(await content.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(1)
})
