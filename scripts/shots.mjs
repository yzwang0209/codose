import { chromium } from 'playwright'
import fs from 'node:fs'

const OUT = 'docs/screenshots'
fs.mkdirSync(OUT, { recursive: true })
const base = 'http://localhost:5178/'

const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })

await p.goto(base, { waitUntil: 'networkidle' })
await p.evaluate(() => localStorage.clear())
await p.reload({ waitUntil: 'networkidle' })

// 首次打开会弹新手引导：先留一张引导截图，再跳过
try {
  await p.waitForSelector('.tour', { timeout: 1500 })
  await p.waitForTimeout(300)
  await p.screenshot({ path: `${OUT}/01b-tour.png` })
  await p.getByRole('button', { name: '跳过' }).click()
  await p.waitForTimeout(320)
} catch {
  // 没弹出就继续
}

await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/01-empty.png` })

// 载入抗凝示例
await p.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await p.waitForTimeout(700)
await p.screenshot({ path: `${OUT}/02-today.png` })

// 打开冲突抽屉
const cards = p.locator('.finding')
console.log('findings:', await cards.count())
if (await cards.count()) {
  await cards.first().click()
  await p.waitForTimeout(500)
  await p.screenshot({ path: `${OUT}/03-drawer.png` })
  await p.keyboard.press('Escape')
  await p.waitForTimeout(300)
}

// 食物选择器
await p.locator('.meal__tools .icon-btn').first().click()
await p.waitForTimeout(500)
await p.screenshot({ path: `${OUT}/04-picker.png` })
await p.keyboard.press('Escape')

// 一周（抗凝场景 → 默认维 K）
await p.goto(base + '#/week', { waitUntil: 'networkidle' })
await p.waitForTimeout(600)
await p.screenshot({ path: `${OUT}/05-week.png` })

// 一周（切到钾，验证营养素切换）
await p.locator('.ntab', { hasText: '钾' }).first().click()
await p.waitForTimeout(500)
await p.screenshot({ path: `${OUT}/05b-week-potassium.png` })

// 用药
await p.goto(base + '#/meds', { waitUntil: 'networkidle' })
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/06-meds.png` })

// 用药：搜商品名 → 展开成分
await p.locator('.searchbox input').fill('感冒灵')
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/06b-med-search.png` })
await p.locator('.medhit').first().click()
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/06c-med-product.png` })

// 关于
await p.goto(base + '#/about', { waitUntil: 'networkidle' })
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/07-about.png` })

// 感冒场景：验证「来自感冒灵颗粒」的来源标注
await p.evaluate(() => localStorage.clear())
await p.goto(base, { waitUntil: 'networkidle' })
await p.waitForTimeout(300)
try {
  await p.waitForSelector('.tour', { timeout: 1500 })
  await p.getByRole('button', { name: '跳过' }).click()
  await p.waitForTimeout(320)
} catch {
  // 没弹出就继续
}
await p.getByRole('button', { name: '感冒用药' }).first().click()
await p.waitForTimeout(700)
await p.screenshot({ path: `${OUT}/10-cold-scenario.png` })
console.log('cold findings:', await p.locator('.finding').count(), 'via:', await p.locator('.finding__via').count())

// 打印预览（模拟 print media，A4 宽度）
await p.emulateMedia({ media: 'print' })
await p.setViewportSize({ width: 794, height: 1123 })
await p.goto(base + '#/', { waitUntil: 'networkidle' })
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/11-print.png`, fullPage: true })
await p.emulateMedia({ media: 'screen' })
await p.setViewportSize({ width: 1440, height: 900 })

// 1024 两栏
await p.setViewportSize({ width: 1024, height: 900 })
await p.goto(base + '#/', { waitUntil: 'networkidle' })
await p.waitForTimeout(400)
await p.screenshot({ path: `${OUT}/09-tablet.png` })
await p.setViewportSize({ width: 1440, height: 900 })

// 移动端
const m = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true })
const mp = await m.newPage()
await mp.goto(base + '#/', { waitUntil: 'networkidle' })
try {
  await mp.waitForSelector('.tour', { timeout: 1500 })
  await mp.screenshot({ path: `${OUT}/08b-tour-mobile.png` })
  await mp.getByRole('button', { name: '跳过' }).click()
  await mp.waitForTimeout(320)
} catch {
  // 没弹出就继续
}
await mp.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await mp.waitForTimeout(700)
await mp.screenshot({ path: `${OUT}/08-mobile.png`, fullPage: false })
const overflow = await mp.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
console.log('mobile overflow:', overflow)

// 桌面溢出检查
const desk = await p.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth }))
console.log('desktop overflow:', desk)
console.log('errors:', errors.length ? errors : 'none')

await b.close()
