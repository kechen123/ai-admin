import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'

const base = process.env.BASE_URL ?? 'http://localhost:5173'
const dir = new URL('./', import.meta.url)
const browser = await chromium.launch()
const samples = []
const sizes = [[1280,800],[1440,900],[1920,1080]]
const selectors = {
  nav: '.admin-nav', top: '.admin-topbar', content: '.admin-content',
  title: 'main h1', heading: '.directory-header', filter: '.directory-filters',
  input: 'main input', button: 'main .semi-button', table: 'main table',
  head: 'main th', row: 'main tbody tr', scroll: '.directory-table__scroll',
  drawer: '[role=dialog]', form: 'form',
  loginCard: '.login-card', loginTitle: '.login-card__title', loginInput: '.login-card input',
  loginSubmit: '.login-card__submit', tree: '.directory-split > section',
}

try {
  await Promise.all(['light','dark'].flatMap(theme => sizes.map(async ([width,height]) => {
    const group = `${width}x${height}-${theme}`
    const context = await browser.newContext({ viewport: {width,height}, colorScheme: theme })
    const page = await context.newPage()
    page.setDefaultTimeout(60000)
    await mkdir(new URL(group + '/', dir), {recursive:true})
    async function shoot(name) {
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      if (await page.getByRole('dialog').isVisible()) {
        // Settle the overlay before measuring its position.
        await page.waitForTimeout(500)
      }
      const geometry = await page.evaluate(entries => Object.fromEntries(Object.entries(entries).flatMap(([key,selector]) => {
        const element = document.querySelector(selector)
        if (!element) return []
        const box = element.getBoundingClientRect()
        const style = getComputedStyle(element)
        return [[key,{x:Math.round(box.x),y:Math.round(box.y),width:Math.round(box.width),height:Math.round(box.height),
          font:style.fontFamily,size:style.fontSize,line:style.lineHeight,padding:style.padding,gap:style.gap,
          overflow:[style.overflowX,style.overflowY],scroll:[element.scrollWidth,element.scrollHeight],client:[element.clientWidth,element.clientHeight]}]]
      })), selectors)
      await page.screenshot({path:fileURLToPath(new URL(group + '/' + name + '.png',dir)),animations:'disabled'})
      samples.push({group,name,path:new URL(page.url()).pathname, geometry})
      console.log(group,name)
    }
    const open = path => page.goto(base + path,{waitUntil:'domcontentloaded',timeout:90000})
    const row = name => page.getByRole('row', {name:new RegExp(name)}).first()
    const list = name => page.getByRole('region',{name:name+'列表',exact:true})
    await open('/login')
    await page.getByRole('heading',{name:'登录后台工作台'}).waitFor()
    await page.getByRole('button',{name:'登录',exact:true}).waitFor()
    await shoot('login')
    await page.getByRole('button',{name:/管理员/}).click()
    await page.getByRole('button',{name:'登录',exact:true}).click()
    await page.getByRole('button',{name:'账号菜单'}).waitFor()
    await page.getByRole('navigation',{name:'主导航'}).getByRole('link',{name:'首页',exact:true}).waitFor()
    await shoot('home')
    await open('/products')
    await row('燕麦色桌面收纳盒').waitFor()
    await shoot('products')
    for (const [name,action] of [['product-detail','查看详情 燕麦色桌面收纳盒'],['product-edit','编辑 燕麦色桌面收纳盒'],['personal-view','视图设置']]) {
      const trigger = name === 'product-detail' ? page.getByRole('link',{name:action}) : page.getByRole('button',{name:action,exact:true})
      await trigger.click()
      await page.getByRole('dialog').waitFor()
      if (name === 'product-detail') await page.getByRole('dialog').getByText('HOME-001',{exact:true}).waitFor()
      await shoot(name)
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({state:'hidden'})
    }
    await open('/users')
    await row('林知远').waitFor()
    await shoot('users')
    await open('/categories')
    await page.getByRole('tree').first().waitFor()
    await list('分类').getByRole('row').nth(1).waitFor()
    await shoot('categories')
    await open('/system/departments')
    await page.getByRole('tree',{name:'部门树'}).waitFor()
    await list('部门').getByRole('row').nth(1).waitFor()
    await shoot('departments')
    await open('/system/roles')
    await page.getByRole('button',{name:'配置权限 普通员工'}).click()
    await page.getByRole('dialog',{name:'配置「普通员工」的权限'}).waitFor()
    await shoot('role-permissions')
    await open('/design-system')
    await page.locator('main h1').waitFor()
    await shoot('design-system')
    await open('/products?scenario=empty')
    await list('商品').getByText('暂无商品',{exact:true}).waitFor()
    await shoot('empty')
    await open('/products?scenario=error')
    await list('商品').getByRole('alert').waitFor()
    await shoot('error')
    // 延后本地演示 GET 的返回，确保截图期间保留真实加载组件。
    await page.addInitScript(() => {
      const fetchData = window.fetch.bind(window)
      window.fetch = async (...args) => {
        const [input] = args
        const url = input instanceof Request ? input.url : String(input)
        if (new URL(url, location.href).pathname === '/api/demo/products') {
          await new Promise(resolve => setTimeout(resolve, 6000))
        }
        return fetchData(...args)
      }
    })
    await open('/products')
    await expect(list('商品')).toHaveAttribute('aria-busy','true')
    await shoot('loading')
    await context.close()
  })))
} finally {
  await writeFile(new URL('geometry.json',dir), JSON.stringify(samples.sort((a,b) => (a.group+a.name).localeCompare(b.group+b.name)),null,2))
  await browser.close()
}
