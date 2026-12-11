import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const output = new URL('./', import.meta.url)
const browser = await chromium.launch()
const checks = expect.configure({ timeout: 20_000 })
const measurements = []

try {
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({ colorScheme: theme, reducedMotion: 'reduce' })
    const shoot = name => page.screenshot({
      path: fileURLToPath(new URL(name+'-'+theme+'.png',output)),
      animations: 'disabled',
    })
    await page.goto(base+'/login')
    await page.getByRole('button', { name: /管理员/ }).click()
    await page.getByRole('button', { name: '登录', exact: true }).click()
    await page.getByRole('button', { name: '账号菜单' }).waitFor()
    const list = page.getByRole('region', { name: '用户列表' })
    const firstUser = list.getByRole('link', { name: '查看详情 林知远' })
    for (const [width,height] of [[1280,800],[1440,900],[1920,1080],[820,820],[390,844]]) {
      await page.setViewportSize({width,height})
      await page.goto(base+'/users')
      await checks(page.locator('body')).toHaveAttribute('theme-mode',theme)
      await checks(firstUser).toBeVisible()
      await checks(list.getByText('共 26 位用户')).toBeVisible()
      await checks(page.getByRole('heading',{name:'用户管理'})).toHaveCSS('clip-path','inset(50%)')
      await checks(list.getByRole('tab')).toHaveCount(0)
      const geometry = await list.evaluate(section=>{
        const main = section.closest('main')
        const toolbar = section.querySelector('form')
        const firstRow = section.querySelector('tbody tr')
        const bounds = toolbar.getBoundingClientRect()
        const controls = [...toolbar.querySelectorAll('button,input,[role="combobox"]')]
          .filter(element=>element.getClientRects().length).map(element=>element.getBoundingClientRect())
        const exceeds = controls.some(rect=>rect.left<bounds.left-1||rect.right>bounds.right+1)
        const overlaps = controls.some((a,i)=>controls.slice(i+1).some(b=>
          a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top))
        return {
          width:Math.round(section.getBoundingClientRect().width),
          firstRowTop:Math.round(firstRow.getBoundingClientRect().top),
          firstRowHeight:Math.round(firstRow.getBoundingClientRect().height),
          pageOverflow:main.scrollWidth-main.clientWidth, exceeds, overlaps,
        }
      })
      checks(geometry.pageOverflow).toBeLessThanOrEqual(1)
      checks(geometry.exceeds || geometry.overlaps).toBeFalsy()
      measurements.push({theme,viewport:width+'x'+height,...geometry})
      await shoot('users-'+width)
      if (width!==1440) continue
      const filter = list.getByRole('button',{name:'筛选',exact:true})
      const status = list.getByRole('combobox',{name:'用户状态'})
      await filter.press('Enter')
      await checks(status).toBeFocused()
      await shoot('filters-open')
      await status.click()
      await page.getByRole('option',{name:'启用'}).click()
      await list.getByRole('button',{name:'应用筛选'}).click()
      await checks(filter).toBeFocused()
      await checks(list.getByText('共 21 位用户')).toBeVisible()
      await checks(list.getByRole('button',{name:'移除筛选：启用'})).toBeVisible()
      await shoot('filters-applied')
      await firstUser.press('Enter')
      const detail = page.getByRole('dialog',{name:'用户详情'})
      await checks(detail.getByText('user01@example.com',{exact:true})).toBeVisible()
      await checks(page).toHaveURL(/user=1/)
      await shoot('detail')
      await detail.getByRole('button',{name:'返回列表'}).press('Enter')
      await checks(firstUser).toBeFocused()
      await checks(list.getByRole('button',{name:'移除筛选：启用'})).toBeVisible()
    }
    await page.close()
  }
  await writeFile(new URL('measurements.json',output),JSON.stringify(measurements,null,2))
  console.log('Verified',measurements.length,'theme/viewport pairs plus filter and deep-link return')
} finally {
  await browser.close()
}
