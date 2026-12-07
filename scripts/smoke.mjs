import { chromium } from 'playwright'

const base = 'http://localhost:5178/'
const b = await chromium.launch()
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
const p = await ctx.newPage()
const errors = []
p.on('pageerror', (e) => errors.push('pageerror: ' + e.message))
p.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()) })

const count = () => p.locator('.finding').count()

/** 首次打开会弹新手引导，跑冒烟前先关掉，否则遮罩会挡住点击 */
const dismissTour = async () => {
  try {
    await p.waitForSelector('.tour', { timeout: 1500 })
    await p.getByRole('button', { name: '跳过' }).click()
    await p.waitForTimeout(320)
  } catch {
    // 没弹出就继续
  }
}
const log = (...a) => console.log(...a)

await p.goto(base, { waitUntil: 'networkidle' })
await p.evaluate(() => localStorage.clear())
await p.reload({ waitUntil: 'networkidle' })
await dismissTour()

// 1. 空状态
log('1 空状态冲突数:', await count())

// 2. 载入示例（抗凝场景）
await p.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await p.waitForTimeout(500)
log('2 抗凝示例冲突数:', await count())

// 3. 改晚餐时间 → 西柚冲突应消失
const dinnerCard = p.locator('.meal').filter({ hasText: '晚餐' }).first()
const dinnerTime = dinnerCard.locator('.meal__time-input')
await dinnerTime.fill('08:30')
await dinnerTime.blur()
await p.waitForTimeout(400)
log('3 晚餐改到 08:30 后冲突数:', await count(), '(期望 2)')
const titles = await p.locator('.finding__title').allInnerTexts()
log('   剩余:', titles.map((t) => t.replace(/\s+/g, '')))

// 4. 撤销更改
await dinnerTime.fill('18:30')
await dinnerTime.blur()
await p.waitForTimeout(400)
log('4 改回 18:30 后冲突数:', await count(), '(期望 3)')

// 5. 快速加食物
await p.getByRole('button', { name: '加半个西柚' }).click()
await p.waitForTimeout(400)
await p.locator('.portion', { hasText: '半个' }).first().click()
await p.waitForTimeout(300)
log('5 加西柚后提示:', await p.locator('.toast').first().innerText())
await p.keyboard.press('Escape')
await p.waitForTimeout(200)

// 6. ⌘K 面板（搜通用名）
await p.keyboard.press('Control+k')
await p.waitForTimeout(300)
const paletteOpen = await p.locator('.palette').count()
await p.locator('.palette__input input').fill('华法林')
await p.waitForTimeout(300)
log('6 ⌘K 面板:', paletteOpen, '命中:', await p.locator('.palette__item').count())
await p.locator('.palette__item').first().click()
await p.waitForTimeout(200)
log('   进入剂量确认:', await p.locator('.palette .field').count())
await p.keyboard.press('Escape')

// 6b. ⌘K 搜商品名 → 应能展开成成分
await p.keyboard.press('Control+k')
await p.waitForTimeout(300)
await p.locator('.palette__input input').fill('999')
await p.waitForTimeout(300)
const prodHit = await p.locator('.palette__item', { hasText: '商品药' }).count()
log('6b 搜「999」命中商品:', prodHit)
await p.locator('.palette__item', { hasText: '商品药' }).first().click()
await p.waitForTimeout(300)
log('   展开成分条数:', await p.locator('.palette .inglist .ing').count(), '(期望 4)')
await p.keyboard.press('Escape')

// 7. 用药页编辑剂量
await p.goto(base + '#/meds', { waitUntil: 'networkidle' })
await p.locator('.medcard').first().getByRole('button', { name: '编辑' }).click()
await p.waitForTimeout(200)
const doseInput = p.locator('.medcard').first().locator('input[type=number]')
await doseInput.fill('5')
await p.locator('.medcard').first().getByRole('button', { name: '保存' }).click()
await p.waitForTimeout(300)
log('7 用药页剂量已改为:', await p.locator('.medcard').first().locator('.medcard__doseval').innerText())

// 8. 删除二次确认
await p.locator('.medcard').nth(1).getByRole('button', { name: /删除/ }).click()
await p.waitForTimeout(200)
log('8 删除确认框出现:', await p.locator('.confirm').count())
await p.getByRole('button', { name: '取消' }).first().click()

// 9. 商品识别全链路：清空 → 感冒场景 → 搜商品 → 展开 → 今日页标注来源
await p.evaluate(() => localStorage.clear())
await p.goto(base, { waitUntil: 'networkidle' })
await p.waitForTimeout(300)
await dismissTour()
await p.getByRole('button', { name: '感冒用药' }).first().click()
await p.waitForTimeout(600)
log('9 感冒场景冲突数:', await count(), '(期望 ≥2)')
const coldTitles = await p.locator('.finding__title').allInnerTexts()
log('   结论:', coldTitles.map((t) => t.replace(/\s+/g, '')))
const viaCount = await p.locator('.finding__via').count()
log('   标注来源的条数:', viaCount, '(期望 ≥1)')
if (viaCount > 0) log('   来源标注:', await p.locator('.finding__via').first().innerText())

// 10. 一周页：营养素切换
await p.goto(base + '#/week', { waitUntil: 'networkidle' })
await p.waitForTimeout(400)
log('10 一周页 tab 数:', await p.locator('.ntab').count(), '(期望 6)')
const active0 = await p.locator('.ntab[data-active="true"]').innerText()
log('   默认选中:', active0.replace(/\s+/g, ' '))
await p.locator('.ntab', { hasText: '钾' }).first().click()
await p.waitForTimeout(400)
const active1 = await p.locator('.ntab[data-active="true"]').innerText()
const chartLabel = await p.locator('.chart').getAttribute('aria-label')
log('   切到:', active1.replace(/\s+/g, ' '), '| 图表:', chartLabel?.slice(0, 30))
log('   副标题:', await p.locator('.pagehead__sub').innerText())

// 11. 用药页搜索商品 → 展开 → 添加
await p.goto(base + '#/meds', { waitUntil: 'networkidle' })
await p.locator('.searchbox input').fill('感冒灵')
await p.waitForTimeout(300)
log('11 搜「感冒灵」命中:', await p.locator('.medhit').count())
await p.locator('.medhit').first().click()
await p.waitForTimeout(300)
log('   成分条数:', await p.locator('.inglist .ing').count(), '(期望 4)')
log('   反向索引按钮:', await p.locator('.reverse__item').count())
const addBtn = p.getByRole('button', { name: /按此药添加/ })
log('   添加按钮:', (await addBtn.innerText()).replace(/\s+/g, ' '))
await addBtn.click()
await p.waitForTimeout(500)
log('   toast:', await p.locator('.toast').first().innerText())
log('   卡片带来源标注:', await p.locator('.medcard__via').count())

// 11b. 成分 → 常见药的反向索引
await p.getByRole('button', { name: '换一个' }).click()
await p.waitForTimeout(200)
await p.locator('.searchbox input').fill('对乙酰氨基酚')
await p.waitForTimeout(300)
await p.locator('.medhit').first().click()
await p.waitForTimeout(300)
log('11b 选中成分:', (await p.locator('.picked__name').innerText()).trim())
log('    含此成分的常见药:', await p.locator('.reverse__item').count(), '(期望 ≥5)')
log('    无规则提示是否显示:', await p.locator('.picked__foot--note').count())

// 12. 响应式：八个宽度，三个页面都要不溢出
for (const route of ['#/', '#/week', '#/meds']) {
  for (const w of [1440, 1280, 1024, 900, 768, 520, 390, 360]) {
    await p.setViewportSize({ width: w, height: 900 })
    await p.goto(base + route, { waitUntil: 'networkidle' })
    await p.waitForTimeout(200)
    const o = await p.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      cw: document.documentElement.clientWidth,
    }))
    if (o.sw > o.cw) log(`12 ❌ ${route} @${w}: scrollWidth=${o.sw} clientWidth=${o.cw}`)
  }
}
log('12 响应式检查完成（未列出即无溢出）')

log('错误:', errors.length ? errors : 'none')
await b.close()
