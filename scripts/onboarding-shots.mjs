/**
 * 生成引导用高亮图。
 *
 * 两个决定：
 * 1. 整页截图 + 挖洞遮罩，而不是只裁目标元素——200×40 的导航条单独一张，
 *    用户看不出它在页面什么位置。
 * 2. 桌面截取以目标为中心的 720×720 窗口，而不是整页 1440×900。整页缩到卡片
 *    宽度只有 1/3，字全糊了；720 缩到 480 只缩 0.67 倍，目标仍然看得清。
 *
 * 输出到 public/onboarding/：这些图要随页面加载，不能放在 docs 里被构建忽略。
 * 用法：先 npm run dev，再 node scripts/onboarding-shots.mjs
 */
import { chromium } from 'playwright'
import fs from 'node:fs'

const OUT = 'public/onboarding'
fs.mkdirSync(OUT, { recursive: true })
const base = 'http://localhost:5178/'

async function spotlight(page, selector, pad = 8) {
  await page.evaluate(
    ([sel, padding]) => {
      document.getElementById('__tour')?.remove()
      const el = document.querySelector(sel)
      if (!el) return
      const r = el.getBoundingClientRect()
      const m = document.createElement('div')
      m.id = '__tour'
      m.style.cssText = [
        'position:fixed',
        'pointer-events:none',
        'z-index:9999',
        `left:${r.left - padding}px`,
        `top:${r.top - padding}px`,
        `width:${r.width + padding * 2}px`,
        `height:${r.height + padding * 2}px`,
        'border-radius:14px',
        'box-shadow:0 0 0 9999px rgba(20,28,24,.58)',
        'outline:2px solid rgba(255,253,247,.92)',
      ].join(';')
      document.body.appendChild(m)
    },
    [selector, pad],
  )
  await page.waitForTimeout(140)
}

/** 截图脚本自己也会触发新手引导，先关掉，否则遮罩会挡住点击 */
async function dismissTour(page) {
  try {
    await page.waitForSelector('.tour', { timeout: 1200 })
    await page.getByRole('button', { name: '跳过' }).click()
    await page.waitForTimeout(320)
  } catch {
    // 没有弹出就继续
  }
}

async function clearSpot(page) {
  await page.evaluate(() => document.getElementById('__tour')?.remove())
}

/** 桌面：以目标为中心取 720×720 窗口 */
async function shootWindow(page, selector, file, size = 720) {
  const el = page.locator(selector).first()
  if (!(await el.count())) {
    console.log('跳过（未找到）', selector)
    return
  }
  // fixed 元素（如抽屉）的 rect 就是视口坐标，不能再叠加 scroll
  const isFixed = await el.evaluate((n) => getComputedStyle(n).position === 'fixed')
  if (isFixed) await page.evaluate(() => window.scrollTo(0, 0))
  else await el.scrollIntoViewIfNeeded()
  await page.waitForTimeout(160)
  await spotlight(page, selector)

  const box = await el.boundingBox()
  const scroll = isFixed ? { x: 0, y: 0 } : await page.evaluate(() => ({ x: window.scrollX, y: window.scrollY }))
  const pageW = await page.evaluate(() => document.documentElement.scrollWidth)
  const pageH = await page.evaluate(() => document.documentElement.scrollHeight)

  const cx = (box?.x ?? 0) + (box?.width ?? 0) / 2 + scroll.x
  const cy = (box?.y ?? 0) + (box?.height ?? 0) / 2 + scroll.y
  const x = Math.max(0, Math.min(cx - size / 2, pageW - size))
  // 全高的固定层（抽屉）从顶部开始取景，否则标题会被裁掉
  const y = isFixed && (box?.height ?? 0) > 700 ? 0 : Math.max(0, Math.min(cy - size / 2, pageH - size))

  await page.screenshot({ path: `${OUT}/${file}`, clip: { x, y, width: size, height: size } })
  await clearSpot(page)
  console.log('✓', file, `${size}×${size}`)
}

/** 移动：整页即可，390 宽缩到卡片宽度几乎不缩 */
async function shootFull(page, selector, file, pad = 8) {
  const el = page.locator(selector).first()
  if (!(await el.count())) {
    console.log('跳过（未找到）', selector)
    return
  }
  await el.scrollIntoViewIfNeeded()
  await page.waitForTimeout(120)
  await spotlight(page, selector, pad)
  await page.screenshot({ path: `${OUT}/${file}` })
  await clearSpot(page)
  console.log('✓', file)
}

const b = await chromium.launch()

/* ---- 桌面 1440 ---- */
const desktop = await b.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await desktop.goto(base, { waitUntil: 'networkidle' })
await desktop.evaluate(() => localStorage.clear())
await desktop.reload({ waitUntil: 'networkidle' })
await dismissTour(desktop)
await desktop.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await desktop.waitForTimeout(900)

await shootWindow(desktop, '.nav', '01-nav.png')
await shootWindow(desktop, '.medlist', '02-medlist.png')
await shootWindow(desktop, '.tl', '03-timeline.png')
await shootWindow(desktop, '.finding', '04-finding.png')

// 点开一张冲突卡，截证据抽屉
await desktop.locator('.finding').first().click()
await desktop.waitForTimeout(600)
await shootWindow(desktop, '.drawer', '05-drawer.png', 520)
await desktop.keyboard.press('Escape')
await desktop.waitForTimeout(300)

/* ---- 移动 390 ---- */
const ctx = await b.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
})
const mobile = await ctx.newPage()
await mobile.goto(base, { waitUntil: 'networkidle' })
await dismissTour(mobile)
await mobile.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await mobile.waitForTimeout(900)

await shootWindow(mobile, '.mobilebar', 'm1-mobilebar.png', 390)
await shootWindow(mobile, '.medlist', 'm2-medlist.png', 390)
await mobile.goto(base + '#/meds', { waitUntil: 'networkidle' })
await mobile.waitForTimeout(500)
await shootWindow(mobile, '.searchbox', 'm3-search.png', 390)

await b.close()
console.log('done →', OUT)
