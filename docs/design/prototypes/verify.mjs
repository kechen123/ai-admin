import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const root = new URL('./',import.meta.url)
const browser = await chromium.launch()
const results = []
const path = name => fileURLToPath(new URL('screens/'+name+'.png',root))
await mkdir(new URL('screens/',root),{recursive:true})
const url = (variant,theme,record='') => base+'/docs/design/prototypes/index.html?v='+variant+'&theme='+theme+record
try {
  for (const variant of ['a','b','c']) {
    for (const theme of ['light','dark']) {
      const context = await browser.newContext({reducedMotion:'reduce',viewport:{width:1440,height:900}})
      const page = await context.newPage()
      const errors = []
      page.on('pageerror',error=>errors.push(error.message))
      for (const [width,height] of [[1280,800],[1440,900],[1920,1080],[820,820],[390,844]]) {
        await page.setViewportSize({width,height})
        await page.goto(url(variant,theme))
        await expect(page.locator('html')).toHaveAttribute('data-theme',theme)
        await expect(page.getByRole('status').getByText('第 1–10 条，共 36 件商品')).toBeVisible()
        await expect(page.getByRole('heading',{name:'商品管理'})).toHaveClass('sr')
        await expect(page.getByRole('tab')).toHaveCount(0)
        const geometry = await page.evaluate(() => {
          const box = selector => document.querySelector(selector).getBoundingClientRect()
          const toolbar = box('.toolbar')
          const controls = [...document.querySelectorAll('.toolbar button,.toolbar select,.toolbar input')].filter(el=>el.getClientRects().length > 0).map(el=>el.getBoundingClientRect())
          const overlaps = controls.some((a,i)=>controls.slice(i+1).some(b=>a.x<b.right&&a.right>b.x&&a.y<b.bottom&&a.bottom>b.y))
          const outside = controls.some(rect=>rect.x<toolbar.x-1||rect.right>toolbar.right+1||rect.bottom>toolbar.bottom+1)
          return {tableWidth:Math.round(box('table').width),tableTop:Math.round(box('table').top),firstRowTop:Math.round(box('tbody tr').top),
            row:Math.round(box('tbody tr').height),toolbarHeight:Math.round(toolbar.height),
            tableScroll:document.querySelector('.table-scroll').scrollWidth>document.querySelector('.table-scroll').clientWidth,
            pageScroll:document.documentElement.scrollWidth>innerWidth||document.querySelector('main').scrollWidth>document.querySelector('main').clientWidth,
            overlaps,outside}
        })
        expect(geometry.overlaps || geometry.outside || geometry.pageScroll).toBeFalsy()
        if (width===1440) {
          const contrast = await page.evaluate(() => {
            function luminance(color) {
              if (color.startsWith('#') && color.length===4) color = '#'+[...color.slice(1)].map(value=>value+value).join('')
              const parts = color.startsWith('#')
                ? color.slice(1).match(/../g).map(value=>parseInt(value,16))
                : color.match(/[\d.]+/g).slice(0,3).map(Number)
              return parts.map(value=>value/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4)
                .reduce((total,value,index)=>total+value*[.2126,.7152,.0722][index],0)
            }
            const css = getComputedStyle(document.documentElement)
            const nav = getComputedStyle(document.querySelector('.sidebar'))
            const contrast = (foreground,background) => {
              const [bright,dark]=[luminance(foreground),luminance(background)].sort((a,b)=>b-a)
              return Number(((bright+.05)/(dark+.05)).toFixed(2))
            }
            const link = getComputedStyle(document.querySelector('.nav-link'))
            const ratios = {navigation:contrast(link.color,nav.backgroundColor)}
            for (const [key,fore,back] of [['body','ink','surface'],['secondary','muted','surface'],
              ['primary','on-accent','accent'],['success','ok','ok-surface'],['warning','warn','warn-surface'],
              ['danger','danger','danger-surface']]) {
              ratios[key]=contrast(css.getPropertyValue('--'+fore).trim(),css.getPropertyValue('--'+back).trim())
            }
            return ratios
          })
          expect(Math.min(...Object.values(contrast))).toBeGreaterThanOrEqual(4.5)
          geometry.contrast = contrast
        }
        results.push({variant,theme,width,height,...geometry})
        if(width>=1280) await page.screenshot({path:path(variant+'-'+theme+'-'+width),animations:'disabled'})
      }
      await page.setViewportSize({width:1280,height:800})
      await page.goto(url(variant,theme))
      await page.keyboard.press('Tab')
      await expect(page.getByRole('link',{name:'跳到主要内容'})).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('main')).toBeFocused()
      await page.getByRole('button',{name:'更多操作',exact:true}).focus()
      await expect(page.locator('#tooltip')).toHaveText('更多操作')
      await expect(page.locator('#tooltip')).toBeVisible()
      const search = page.getByRole('searchbox',{name:'搜索商品名称或 SKU'})
      await search.focus()
      await page.keyboard.type('TECH')
      await expect(page.locator('#count')).toHaveText(/共 6 件/)
      await page.getByRole('button',{name:'移除关键词条件'}).press('Enter')
      await expect(search).toBeFocused()
      const category = page.getByRole('combobox',{name:'分类',exact:true})
      if (variant !== 'b') {
        const filter = page.getByRole('button',{name:'筛选',exact:true})
        await filter.press('Enter')
        await expect(category).toBeFocused()
        await page.screenshot({path:path(variant+'-'+theme+'-filter-open'),animations:'disabled'})
      }
      await category.selectOption('数码配件')
      if (variant !== 'b') {
        await page.getByRole('button',{name:'应用',exact:true}).press('Enter')
        await expect(page.getByRole('button',{name:'筛选',exact:true})).toBeFocused()
      }
      await expect(page.getByRole('button',{name:'移除分类条件'})).toBeVisible()
      await expect(page.locator('#count')).toHaveText(/共 6 件/)
      await page.screenshot({path:path(variant+'-'+theme+'-filtered'),animations:'disabled'})
      const sort = page.getByRole('button',{name:'排序',exact:true})
      await sort.press('Enter')
      await page.getByRole('button',{name:'库存从低到高'}).press('Enter')
      await expect(sort).toBeFocused()
      await expect(page.locator('#rows tr').first()).toContainText('65W')
      await page.getByRole('button',{name:'列设置',exact:true}).press('Enter')
      await page.getByRole('checkbox',{name:'更新时间'}).press('Space')
      await expect(page.getByRole('columnheader',{name:'更新时间'})).toHaveCount(0)
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button',{name:'列设置',exact:true})).toBeFocused()
      await page.getByRole('button',{name:'个人视图',exact:true}).press('Enter')
      await page.getByRole('button',{name:'保存当前视图'}).press('Enter')
      await page.getByRole('textbox',{name:'视图名称'}).fill('库存巡检')
      await page.getByRole('button',{name:'保存视图',exact:true}).press('Enter')
      await expect(page.getByRole('button',{name:'库存巡检'})).toBeFocused()
      await page.getByRole('button',{name:'重置筛选'}).press('Enter')
      await page.getByRole('button',{name:'个人视图',exact:true}).press('Enter')
      await page.getByRole('button',{name:'库存巡检',exact:true}).press('Enter')
      await expect(page.getByRole('button',{name:'移除分类条件'})).toBeVisible()
      await page.getByRole('checkbox',{name:/选择 65W/}).press('Space')
      await expect(page.locator('#selected')).toHaveText('已选择 1 件')
      await page.getByRole('button',{name:'批量下架',exact:true}).press('Enter')
      await expect(page.getByRole('dialog',{name:'批量下架'})).toBeVisible()
      await page.getByRole('dialog').getByRole('button',{name:'下架',exact:true}).press('Enter')
      await expect(page.getByRole('row',{name:/65W/})).toContainText('下架')
      await expect(page.locator('#batch')).toBeHidden()
      const item = page.getByRole('link',{name:/65W/})
      await item.press('Enter')
      await expect(page.getByRole('dialog',{name:'商品详情'})).toBeVisible()
      await expect(page).toHaveURL(/record=product-2/)
      await page.keyboard.press('Escape')
      await expect(item).toBeFocused()
      await page.goto(url(variant,theme,'&record=product-2'))
      await expect(page.getByRole('dialog',{name:'商品详情'})).toBeVisible()
      await page.getByRole('button',{name:'编辑商品'}).press('Enter')
      await expect(page.getByRole('textbox',{name:'商品名称'})).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('button',{name:'新增商品'})).toBeFocused()
      await page.getByRole('button',{name:'新增商品'}).press('Enter')
      await expect(page.getByRole('dialog',{name:'新增商品'})).toBeVisible()
      await page.keyboard.press('Escape')
      await page.keyboard.press('Control+k')
      await expect(page.getByRole('textbox',{name:'搜索页面'})).toBeFocused()
      await page.keyboard.press('Escape')
      await page.getByRole('button',{name:'下一页'}).press('Enter')
      await expect(page.locator('#count')).toHaveText(/第 11–20 条/)
      await page.getByRole('button',{name:'切换主题'}).press('Enter')
      await expect(page.locator('html')).toHaveAttribute('data-theme',theme==='dark'?'light':'dark')
      expect(errors).toEqual([])
      results.push({variant,theme,keyboardAndInteractions:'passed'})
      await context.close()
    }
  }
  const compare = await browser.newPage({viewport:{width:1740,height:828}})
  await compare.goto(base+'/docs/design/prototypes/compare.html')
  await compare.locator('img').last().waitFor()
  await compare.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  await compare.screenshot({path:path('comparison'),fullPage:true})
} finally {
  await writeFile(new URL('qa.json',root), JSON.stringify(results,null,2))
  await browser.close()
}
console.log('Verified',results.length,'viewport and interaction runs')
