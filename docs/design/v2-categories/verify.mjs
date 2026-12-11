import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const folder = new URL('./', import.meta.url)
const check = expect.configure({ timeout: 20_000 })
const browser = await chromium.launch()
const measurements = []

try {
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({ colorScheme:theme, reducedMotion:'reduce' })
    const shoot = name => page.screenshot({path:fileURLToPath(new URL(name+'-'+theme+'.png',folder)),animations:'disabled'})
    await page.goto(base+'/login')
    await page.getByRole('button',{name:/管理员/}).click()
    await page.getByRole('button',{name:'登录',exact:true}).click()
    await page.getByRole('button',{name:'账号菜单'}).waitFor()
    const list = page.getByRole('region',{name:'分类列表'})
    const panel = page.getByRole('region',{name:'分类树面板'})
    const tree = page.getByRole('tree',{name:'分类树'})
    const range = panel.getByRole('button',{name:'选择分类范围'})
    for (const [width,height] of [[1280,800],[1440,900],[1920,1080],[820,820],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.goto(base+'/categories?nodeId=category-5')
      await check(page.locator('body')).toHaveAttribute('theme-mode',theme)
      await check(list.getByText('共 4 个分类')).toBeVisible()
      await check(page.getByRole('heading',{name:'分类管理'})).toHaveCSS('clip-path','inset(50%)')
      if (width>1000) await check(tree.getByRole('treeitem',{name:'书写工具'})).toHaveAttribute('aria-selected','true')
      else {
        await check(tree).toBeHidden()
        await check(range).toContainText('书写工具')
      }
      const geometry = await list.evaluate(section=>{
        const main = section.closest('main')
        const form = section.querySelector('form')
        const box = form.getBoundingClientRect()
        const controls = [...form.querySelectorAll('button,input,[role="combobox"]')]
          .filter(element=>element.getClientRects().length).map(element=>element.getBoundingClientRect())
        const overlaps = controls.some((a,i)=>controls.slice(i+1).some(b=>
          a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top))
        return {
          resultWidth:Math.round(section.getBoundingClientRect().width),
          treeWidth:Math.round(main.querySelector('.cat-tree-panel').getBoundingClientRect().width),
          firstRowTop:Math.round(section.querySelector('tbody tr').getBoundingClientRect().top),
          pageOverflow:main.scrollWidth-main.clientWidth, overlaps,
          exceeds:controls.some(rect=>rect.left<box.left-1||rect.right>box.right+1),
        }
      })
      check(geometry.pageOverflow).toBeLessThanOrEqual(1)
      check(geometry.overlaps || geometry.exceeds).toBeFalsy()
      if (width>1000) check(geometry.treeWidth).toBeLessThan(geometry.resultWidth)
      measurements.push({theme,viewport:width+'x'+height,...geometry})
      await shoot('categories-'+width)
      if(width===390) {
        await range.press('Enter')
        const selected = tree.getByRole('treeitem',{name:'书写工具'})
        await check(selected).toBeFocused()
        await shoot('mobile-tree-open')
        await selected.press('Escape')
        await check(range).toBeFocused()
        await check(tree).toBeHidden()
      }
      if(width===1440) {
        const filter = list.getByRole('button',{name:'筛选',exact:true})
        await filter.press('Enter')
        await check(list.getByRole('combobox',{name:'分类状态'})).toBeFocused()
        await shoot('filters-open')
        await list.getByRole('combobox',{name:'分类状态'}).click()
        await page.getByRole('option',{name:'停用'}).click()
        await list.getByRole('button',{name:'应用筛选'}).click()
        await check(list.getByRole('button',{name:'移除筛选：停用'})).toBeVisible()
        await check(tree.getByRole('treeitem',{name:'书写工具'})).toHaveAttribute('aria-selected','true')
        await shoot('filters-applied')
        await list.getByRole('button',{name:'重置筛选'}).press('Enter')
        await check(list.getByText('共 4 个分类')).toBeVisible()
        await check(page).toHaveURL(/nodeId=category-5/)
      }
    }
    await page.close()
  }
  await writeFile(new URL('measurements.json',folder),JSON.stringify(measurements,null,2))
  console.log('Verified',measurements.length,'theme/viewport pairs and category scope flows')
} finally {
  await browser.close()
}
