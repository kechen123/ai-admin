import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect as testExpect } from '@playwright/test'

const expect = testExpect.configure({ timeout: 20_000 })
const base = process.env.BASE_URL ?? 'http://localhost:5173'
const output = new URL('./', import.meta.url)
const browser = await chromium.launch()
const measurements = []

try {
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({ colorScheme: theme, reducedMotion: 'reduce' })
    const shoot = (name) => page.screenshot({
      path: fileURLToPath(new URL(name+'-'+theme+'.png',output)), animations: 'disabled',
    })
    const list = page.getByRole('region', { name: '商品列表' })
    const filter = page.getByRole('button', { name: '筛选', exact: true })
    await page.goto(base+'/login')
    await page.getByRole('button', { name: /管理员/ }).click()
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await page.getByRole('button', { name: '账号菜单' }).waitFor()
    for (const [width,height] of [[1280,800],[1440,900],[1920,1080],[820,820],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.goto(base+'/products')
      await expect(page.locator('body')).toHaveAttribute('theme-mode',theme)
      await expect(list.getByRole('link',{ name:'查看详情 燕麦色桌面收纳盒' })).toBeVisible()
      await expect(list).toHaveAttribute('aria-busy','false')
      await expect(page.getByRole('heading',{name:'商品管理'})).toHaveCSS('clip-path','inset(50%)')
      await expect(list.getByRole('tab')).toHaveCount(0)
      await expect(filter).toHaveAttribute('aria-expanded','false')
      await expect(list.getByRole('combobox',{ name:'商品分类' })).toBeHidden()
      const dims = await list.evaluate(section=>{
        const main = section.closest('main')
        const form = section.querySelector('form')
        const firstRow = section.querySelector('tbody tr')
        const bounds = form.getBoundingClientRect()
        const controls = [...form.querySelectorAll('button,[role="combobox"],input')].filter(
          el=>el.getClientRects().length && getComputedStyle(el).visibility==='visible',
        ).map(el=>el.getBoundingClientRect())
        const exceeds = controls.some(rect=>rect.left<bounds.left-1||rect.right>bounds.right+1||
          rect.top<bounds.top-1||rect.bottom>bounds.bottom+1)
        const overlaps = controls.some((a,i)=>controls.slice(i+1).some(b=>
          a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top))
        return {
          listWidth:Math.round(section.getBoundingClientRect().width),
          firstRowTop:Math.round(firstRow.getBoundingClientRect().top),
          rowHeight:Math.round(firstRow.getBoundingClientRect().height),
          toolbarHeight:Math.round(bounds.height), overflow:main.scrollWidth-main.clientWidth, exceeds, overlaps,
        }
      })
      expect(dims.overflow).toBeLessThanOrEqual(1)
      expect(dims.exceeds || dims.overlaps).toBeFalsy()
      measurements.push({theme,width,height,...dims})
      await shoot('products-'+width)
      if (width!==1440) continue
      await filter.press('Enter')
      await expect(list.getByRole('combobox',{name:'商品分类'})).toBeFocused()
      await shoot('filters-open')
      await list.getByRole('combobox',{name:'商品分类'}).click()
      await page.getByRole('option',{name:'数码配件'}).click()
      await list.getByRole('button',{name:'应用筛选'}).click()
      await expect(list.getByText('共 6 件商品')).toBeVisible()
      await expect(filter).toBeFocused()
      await shoot('filters-applied')
      await list.getByRole('button',{name:'重置筛选'}).press('Enter')
      await list.getByRole('button',{name:'个人视图'}).press('Enter')
      await expect(page.getByRole('menuitem',{name:'默认视图'})).toBeVisible()
      await shoot('personal-views')
      await page.keyboard.press('Escape')
      await list.getByRole('link',{name:'查看详情 燕麦色桌面收纳盒'}).click()
      const detail = page.getByRole('dialog',{name:'商品详情'})
      await expect(detail.getByText('HOME-001',{exact:true})).toBeVisible()
      await shoot('detail')
      await page.keyboard.press('Escape')
      await expect(detail).toBeHidden()
      await list.getByRole('button',{name:'编辑 燕麦色桌面收纳盒'}).click()
      const edit = page.getByRole('dialog',{name:'编辑商品'})
      await expect(edit.getByRole('textbox',{name:'商品名称*'})).toBeFocused()
      await shoot('edit')
      await page.goto(base+'/products?scenario=empty')
      await expect(list.getByText('暂无商品',{exact:true})).toBeVisible()
      await shoot('empty')
      await page.goto(base+'/products?scenario=error')
      await expect(list.getByRole('alert')).toHaveText('商品列表加载失败。')
      await shoot('error')
    }
    await page.close()
  }
  await writeFile(new URL('measurements.json',output),JSON.stringify(measurements,null,2))
  console.log('Verified',measurements.length,'theme/viewport pairs, filters and product overlays')
} finally {
  await browser.close()
}
