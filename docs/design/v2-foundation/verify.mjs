import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const output = new URL('./', import.meta.url)
const viewports = [[1280,800],[1440,900],[1920,1080],[820,820],[390,844]]
const evidence = []
const browser = await chromium.launch()

try {
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({colorScheme:theme, reducedMotion:'reduce'})
    const shoot = name => page.screenshot({
      path:fileURLToPath(new URL(name+'-'+theme+'.png',output)), animations:'disabled',
    })
    await page.goto(base+'/login')
    await page.getByRole('button',{name:/管理员/}).click()
    await page.getByRole('button',{name:'登录',exact:true}).click()
    await page.getByRole('button',{name:'账号菜单'}).waitFor()
    for (const [width,height] of viewports) {
      await page.setViewportSize({width,height})
      await page.goto(base+'/design-system')
      await expect(page.locator('body')).toHaveAttribute('theme-mode',theme)
      const primary = page.getByRole('button',{name:'主要按钮',exact:true})
      await expect(primary).toHaveCSS('background-color',theme==='dark'?'rgb(165, 181, 255)':'rgb(53, 73, 165)')
      await expect(primary).toHaveCSS('color',theme==='dark'?'rgb(17, 28, 69)':'rgb(255, 255, 255)')
      const detail = await primary.evaluate(button => {
        const main = document.querySelector('.admin-content')
        const bar = document.querySelector('.admin-topbar')
        return {
          sidebar:document.querySelector('.admin-sidebar').offsetWidth,
          topbar:bar.offsetHeight, button:button.offsetHeight,
          input:main.querySelector('.semi-input-wrapper-default').offsetHeight,
          select:main.querySelector('.semi-select').offsetHeight,
          contentOverflow:main.scrollWidth-main.clientWidth,
          primaryBackground:getComputedStyle(button).backgroundColor,
          primaryText:getComputedStyle(button).color,
        }
      })
      expect(detail.topbar).toBe(54)
      expect(detail.button).toBe(34)
      expect(detail.input).toBe(34)
      expect(detail.select).toBe(34)
      expect(detail.contentOverflow).toBeLessThanOrEqual(1)
      evidence.push({theme,width,height,...detail})
      await shoot('design-'+width)
      if (width===1440) {
        const trigger = page.getByRole('button',{name:'全局搜索'})
        await trigger.focus()
        await page.keyboard.press('Control+k')
        const search = page.getByRole('combobox',{name:'搜索页面名称'})
        await expect(search).toBeFocused()
        await search.fill('商品')
        await expect(page.getByRole('option',{name:/商品管理/})).toBeVisible()
        await shoot('search')
        await search.press('Escape')
        await expect(trigger).toBeFocused()
        await page.getByRole('link',{name:'数据展示',exact:true}).click()
        const row = page.locator('.ds-table-wrap').getByRole('row').nth(1)
        await expect(row).toBeVisible()
        const table = page.locator('.ds-table-wrap')
        const tableWidth = (await table.locator('table').boundingBox()).width
        expect(tableWidth).toBeGreaterThanOrEqual((await table.boundingBox()).width - 2)
        const rowHeight = (await row.boundingBox()).height
        expect(rowHeight).toBeGreaterThanOrEqual(50)
        expect(rowHeight).toBeLessThanOrEqual(51)
        detail.sampleRow = rowHeight
        await shoot('table')
        await page.goto(base+'/')
        await page.getByRole('heading',{name:'后台工作台',exact:true}).waitFor()
        await shoot('home')
      }
    }
    await page.close()
  }
  await mkdir(output,{recursive:true})
  await writeFile(new URL('measurements.json',output),JSON.stringify(evidence,null,2))
  console.log('Verified',evidence.length,'theme/viewport pairs and keyboard search in both themes')
} finally {
  await browser.close()
}
