/**
 * 生成「药物 × 食物」规则覆盖矩阵（P2 验收项）。
 *   npx vite-node scripts/coverage.ts
 * 输出：docs/coverage.csv
 *
 * 口径：每种食物取「一份」（portion[0]），按对应规则计算暴露度；
 * 只有 exposure ≥ MIN_EXPOSURE 才记为该格被覆盖。
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { FOODS } from '../src/data/foods'
import { DRUGS } from '../src/data/drugs'
import { RULES } from '../src/data/rules'
import { MIN_EXPOSURE, exposureOf } from '../src/lib/evaluate'
import { LEVEL_LABEL } from '../src/lib/format'

const rows: string[][] = []

const header = ['药物', '药理分类', ...FOODS.map((f) => f.name), '覆盖格数']
rows.push(header)

for (const drug of DRUGS) {
  const rules = RULES.filter((r) => r.drugId === drug.id)
  const cells: string[] = []
  let covered = 0

  for (const food of FOODS) {
    const labels: string[] = []
    for (const rule of rules) {
      const portion = food.portion[0]?.grams ?? 100
      let intake = 0
      let threshold = 1

      if (rule.target.kind === 'nutrient') {
        const value = food.per100g[rule.target.nutrient]
        if (value === null) continue
        intake = (portion / 100) * value
        threshold = rule.target.threshold
      } else if (rule.target.kind === 'food') {
        if (!rule.target.foodIds.includes(food.id)) continue
        intake = 1
      } else {
        if (food.group !== rule.target.group) continue
        intake = 1
      }

      if (exposureOf(intake, threshold) < MIN_EXPOSURE) continue
      const level = rule.severity === 3 ? 'avoid' : rule.severity === 2 ? 'caution' : 'record'
      labels.push(`${LEVEL_LABEL[level]}·${rule.topic}`)
    }
    if (labels.length > 0) covered += 1
    cells.push(labels.join(' / '))
  }

  rows.push([drug.name, drug.class, ...cells, String(covered)])
}

const csv = rows
  .map((row) => row.map((cell) => (/[",\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell)).join(','))
  .join('\n')

mkdirSync('docs', { recursive: true })
writeFileSync('docs/coverage.csv', `\uFEFF${csv}`, 'utf8')

const total = rows.length - 1
const coveredDrugs = rows.slice(1).filter((r) => Number(r[r.length - 1]) > 0).length
console.log(`已写入 docs/coverage.csv：${total} 种药物 × ${FOODS.length} 种食物`)
console.log(`有规则覆盖的药物：${coveredDrugs}/${total}`)
