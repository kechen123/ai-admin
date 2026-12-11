import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const root = new URL('./',import.meta.url)
const browser = await chromium.launch()
const urls = {
  linear:'https://linear.app/docs/display-options',
  stripe:'https://docs.stripe.com/dashboard/basics',
  vercel:'https://vercel.com/geist/table',
  feishu:'https://www.feishu.cn/hc/zh-CN/articles/360049067904',
  ant:'https://preview.pro.ant.design/list/table-list',
  'ant-protable':'https://procomponents.ant.design/components/table/',
  semi:'https://semi.design/zh-CN/show/table',
}
await mkdir(new URL('screens/',root),{recursive:true})
try {
  const records = await Promise.all(Object.entries(urls).map(async ([id,url]) => {
    const page = await browser.newPage({viewport:{width:1440,height:900}})
    try {
      const response = await page.goto(url,{waitUntil:'domcontentloaded',timeout:35000})
      await page.waitForTimeout(1800)
      const file = name => fileURLToPath(new URL('screens/'+name+'.png',root))
      if (id === 'ant-protable') await page.getByText('Demos',{exact:true}).first().click().catch(()=>{})
      if (id === 'stripe') await page.getByRole('button',{name:'Reject all'}).click({timeout:2000}).catch(()=>{})
      const heading = page.getByRole('heading',{name:/Table|表格|筛选|Display options|Dashboard/i}).first()
      if (await heading.isVisible()) await heading.scrollIntoViewIfNeeded()
      await page.screenshot({path:file(id),timeout:10000,animations:'disabled'})
      const sample = await page.locator('body').first().innerText({timeout:4000})
      const interaction = {}
      if (id === 'feishu') {
        const filter = page.getByText('筛选',{exact:true})
        const contents = await filter.all()
        if (contents.length && await contents.at(-1).isVisible()) {
          await contents.at(-1).click()
          await page.waitForTimeout(650)
          await page.screenshot({path:file('feishu-filter'),animations:'disabled'})
          interaction.filterAnchor = await page.evaluate(()=>Math.round(window.scrollY))
        }
      }
      if (id === 'stripe') {
        const catalog = page.getByRole('heading',{name:'Product catalog',exact:true})
        if (await catalog.isVisible()) {
          await catalog.scrollIntoViewIfNeeded()
          await page.screenshot({path:file('stripe-catalog'),animations:'disabled'})
        }
      }
      if (id === 'ant-protable') {
        try {
          await page.locator('table').first().waitFor({timeout:12000})
          const query = page.getByText('查询表格',{exact:true}).first()
          await query.scrollIntoViewIfNeeded()
          await page.evaluate(()=>window.scrollBy(0,300))
          await page.screenshot({path:file('ant-query'),animations:'disabled'})
          interaction.demoRendered = true
        } catch {
          interaction.demoRendered = false
        }
      }
      if (id === 'semi') {
        const button = page.getByRole('button',{name:'Next Page',exact:false}).first()
        const pagination = page.locator('.semi-page-next').first()
        const next = await button.count() ? button : pagination
        if (await next.isVisible()) {
          await next.click({timeout:3000})
          interaction.pagination = await page.locator('.semi-page-item-active').first().innerText().catch(()=>'')
          await page.screenshot({path:file('semi-next'),animations:'disabled'})
        }
      }
      if (id === 'vercel') {
        const dark = page.getByRole('radio',{name:'dark',exact:true});
        if (await dark.isVisible()) {
          await dark.check();
          await page.screenshot({path:file('vercel-dark')});
          interaction.theme = 'dark';
        }
        const code = page.getByText('Show code',{exact:true}).first();
        if (await code.isVisible()) {
          await code.click();
          interaction.showCode = await page.locator('pre').first().isVisible();
          await page.screenshot({path:file('vercel-code')});
        }
      }
      if (id === 'vercel' || id === 'ant-protable') {
        const table = page.locator('table').first()
        if (await table.isVisible()) {
          await table.scrollIntoViewIfNeeded()
          await page.screenshot({path:file(id+'-table'),animations:'disabled'})
          interaction.table = (await table.innerText()).slice(0,180)
        }
      }
      if (id === 'feishu' || id === 'linear' || id === 'stripe') {
        const image = page.locator('main img, article img').first()
        if (await image.isVisible()) {
          await image.scrollIntoViewIfNeeded()
          await page.waitForTimeout(650)
          await page.screenshot({path:file(id+'-example'),animations:'disabled'})
          interaction.example = await image.getAttribute('alt')
        }
      }
      return {id,url:page.url(),status:response?.status(),title:await page.title(),sample:sample.slice(0,850),interaction}
    } catch (error) { return {id,url,error:String(error)} }
    finally { await page.close() }
  }))
  await writeFile(new URL('observations.json',root),JSON.stringify(records,null,2))
  console.table(records.map(({id,status,error,interaction})=>({id,status,error,interaction:JSON.stringify(interaction)})))
} finally { await browser.close() }
