import { writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'

const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(process.env.BASE_URL ?? 'http://localhost:5173', {waitUntil:'domcontentloaded'})
  const seed = await page.evaluate(async () => {
    const { productSeed } = await import('/src/mocks/products/productSeed.ts')
    return productSeed
  })
  await writeFile(new URL('products.js',import.meta.url), 'window.productSeed = ' + JSON.stringify(seed,null,2) + '\n')
  console.log('Exported',seed.length,'repository demo records')
} finally {
  await browser.close()
}
