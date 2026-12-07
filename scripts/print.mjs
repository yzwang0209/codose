import { chromium } from 'playwright'
import fs from 'node:fs'
const b = await chromium.launch()
const p = await b.newPage({ viewport: { width: 1280, height: 900 } })
await p.goto('http://localhost:5178/', { waitUntil: 'networkidle' })
try {
  await p.waitForSelector('.tour', { timeout: 1500 })
  await p.getByRole('button', { name: '跳过' }).click()
  await p.waitForTimeout(320)
} catch {}
await p.getByRole('button', { name: '示例 · 抗凝' }).first().click()
await p.waitForTimeout(600)
const buf = await p.pdf({ path: 'docs/today-print.pdf', format: 'A4', printBackground: true, margin: { top: '0mm', bottom: '0mm', left: '0mm', right: '0mm' } })
const pages = (buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length
console.log('PDF 页数:', pages, '大小:', Math.round(buf.length / 1024), 'KB')
await b.close()
