/**
 * 评估情景：跑 12 组典型输入，输出结果表（docs/scenarios.md 的数据来源）。
 *   npx vite-node scripts/scenarios.ts
 */
import { evaluateDay } from '../src/lib/evaluate'
import { LEVEL_LABEL } from '../src/lib/format'
import { formatDelta } from '../src/lib/time'
import type { Meal, MealSlot, Regimen } from '../src/lib/types'

type Item = [string, number]

const meal = (items: Item[], time = '18:30', slot: MealSlot = 'dinner'): Meal => ({
  id: `m-${slot}-${time}`,
  slot,
  time,
  items: items.map(([foodId, grams], i) => ({ uid: `u${i}`, foodId, grams })),
})

const reg = (drugId: string, times: string[], doseMg = 1): Regimen => ({
  id: `r-${drugId}`,
  drugId,
  doseMg,
  times,
})

interface Scenario {
  no: number
  title: string
  meals: Meal[]
  regimens: Regimen[]
  expect: string
}

const SCENARIOS: Scenario[] = [
  {
    no: 1,
    title: '华法林 08:00 + 晚餐 100g 菠菜',
    meals: [meal([['spinach', 100]])],
    regimens: [reg('warfarin', ['08:00'], 3)],
    expect: '注意，2.00 分；文案强调「保持稳定」而非禁止',
  },
  {
    no: 2,
    title: '华法林 08:00 + 晚餐 50g 纳豆',
    meals: [meal([['natto', 50]])],
    regimens: [reg('warfarin', ['08:00'], 3)],
    expect: '避免，3.00 分；MK-7 半衰期更长',
  },
  {
    no: 3,
    title: '辛伐他汀 21:00 + 晚餐 150g 西柚',
    meals: [meal([['grapefruit', 150]])],
    regimens: [reg('simvastatin', ['21:00'], 20)],
    expect: '避免，3.00 分；CYP3A4 抑制',
  },
  {
    no: 4,
    title: '阿托伐他汀 21:00 + 晚餐 150g 西柚',
    meals: [meal([['grapefruit', 150]])],
    regimens: [reg('atorvastatin', ['21:00'], 20)],
    expect: '注意，2.00 分；生物利用度较高，影响小于辛伐他汀',
  },
  {
    no: 5,
    title: '苯乙肼 18:00 + 晚餐 20g 腐乳',
    meals: [meal([['furu', 20]])],
    regimens: [reg('phenelzine', ['18:00'], 15)],
    expect: '避免，3.00 分；酪胺 7mg 超 6mg 阈值',
  },
  {
    no: 6,
    title: '左甲状腺素 07:00 + 早餐 240ml 牛奶',
    meals: [meal([['milk', 240]], '07:30', 'breakfast')],
    regimens: [reg('levothyroxine', ['07:00'], 0.05)],
    expect: '注意，2.00 分；钙影响吸收',
  },
  {
    no: 7,
    title: '四环素 12:30 + 午餐 240ml 牛奶',
    meals: [meal([['milk', 240]], '12:30', 'lunch')],
    regimens: [reg('tetracycline', ['12:30'], 0.25)],
    expect: '注意，2.00 分；钙螯合',
  },
  {
    no: 8,
    title: '螺内酯 18:00 + 晚餐香蕉 120g + 紫菜 10g',
    meals: [meal([['banana', 120], ['nori', 10]])],
    regimens: [reg('spironolactone', ['18:00'], 20)],
    expect: '注意，1.71 分；钾约 609mg，E 0.76',
  },
  {
    no: 8.5 as unknown as number,
    title: '同上，但螺内酯改到 08:00',
    meals: [meal([['banana', 120], ['nori', 10]])],
    regimens: [reg('spironolactone', ['08:00'], 20)],
    expect: '记录 1.11：相隔 10.5h 超出 6h 窗口，T 衰减到 0.25',
  },
  {
    no: 9,
    title: '华法林 21:00 + 晚餐 150ml 红酒',
    meals: [meal([['wine', 150]])],
    regimens: [reg('warfarin', ['21:00'], 3)],
    expect: '注意，约 2.00 分；酒精 15.75g',
  },
  {
    no: 10,
    title: '环丙沙星 08:00 + 早餐 240ml 牛奶',
    meals: [meal([['milk', 240]], '08:30', 'breakfast')],
    regimens: [reg('ciprofloxacin', ['08:00'], 500)],
    expect: '注意，2.00 分；钙螯合降低吸收',
  },
  {
    no: 11,
    title: '辛伐他汀 21:00 + 晚餐改到 08:30 吃西柚',
    meals: [meal([['grapefruit', 150]], '08:30')],
    regimens: [reg('simvastatin', ['21:00'], 20)],
    expect: '无提示：相差 12.5 小时，超出 4h 窗口',
  },
  {
    no: 12,
    title: '华法林 08:00 + 晚餐 100g 莲藕（维生素 K 未收录）',
    meals: [meal([['lotus', 100]])],
    regimens: [reg('warfarin', ['08:00'], 3)],
    expect: '无提示：数据缺失时不猜，界面显示「未收录」',
  },
  {
    no: 13,
    title: '华法林 08:00 + 晚餐 100g 菠菜 + 100g 莲藕',
    meals: [meal([['spinach', 100], ['lotus', 100]])],
    regimens: [reg('warfarin', ['08:00'], 3)],
    expect: '注意，2.00 分，并标记 partialData（摄入量只是下限）',
  },
  {
    no: 14,
    title: '感冒灵（对乙酰氨基酚 200mg）18:00 + 晚餐 150ml 红酒',
    meals: [meal([['wine', 150]])],
    regimens: [reg('paracetamol', ['18:00'], 200)],
    expect: '注意，2.00 分（2 级规则的分数上限）；酒精 15.75g 超 10g 阈值，E 触顶 1.50',
  },
  {
    no: 15,
    title: '甲硝唑 08:00 + 晚餐 100ml 啤酒',
    meals: [meal([['beer', 100]])],
    regimens: [reg('metronidazole', ['08:00'], 200)],
    expect: '避免，2.60 分；100ml 啤酒约 3.9g 酒精，E 0.78',
  },
  {
    no: 16,
    title: '布洛芬 20:00 + 晚餐 150ml 红酒（补回零规则后的验证）',
    meals: [meal([['wine', 150]])],
    regimens: [reg('ibuprofen', ['20:00'], 300)],
    expect: '注意，约 2.10 分；酒精 15.75g 刚过 15g 阈值',
  },
  {
    no: 17,
    title: '氨氯地平 18:00 + 晚餐 150g 西柚',
    meals: [meal([['grapefruit', 150]])],
    regimens: [reg('amlodipine', ['18:00'], 5)],
    expect: '记录，1.00 分；FDA 标签与 EU SmPC 结论相抵，按「取低」原则降为 1 级',
  },
  {
    no: 18,
    title: '格列本脲 18:00 + 晚餐 200g 红酒',
    meals: [meal([['wine', 200]], '19:00')],
    regimens: [reg('glyburide', ['18:00'], 2.5)],
    expect: '注意，2.00 分；200g 红酒约 21g 酒精，超 15g 阈值，E 1.40',
  },
  {
    no: 19,
    title: '维拉帕米 18:00 + 晚餐 150g 西柚 + 200g 红酒',
    meals: [meal([['grapefruit', 150], ['wine', 200]], '19:00')],
    regimens: [reg('verapamil', ['18:00'], 40)],
    expect: '两张卡：西柚（CYP3A4）与酒精（血醇升高）各一条，均 2.00 分',
  },
]

const lines: string[] = []
lines.push('| # | 情景 | 预期 | 实际输出 | 结论 |')
lines.push('|---|---|---|---|---|')

for (const s of SCENARIOS) {
  const out = evaluateDay({ meals: s.meals, regimens: s.regimens })
  const actual =
    out.length === 0
      ? '无提示'
      : out
          .map(
            (f) =>
              `${f.foodNames.join('、')} × ${f.drugName} → ${LEVEL_LABEL[f.level]} ${f.score.toFixed(2)}（E ${f.exposure.toFixed(2)} / T ${f.timeFactor.toFixed(2)}，${formatDelta(f.deltaMinutes)}）${f.partialData ? '［含未收录数据］' : ''}`,
          )
          .join('<br>')
  const pass = out.length === 0 ? '—' : out[0].level
  lines.push(`| ${s.no} | ${s.title} | ${s.expect} | ${actual} | ${pass} |`)
}

console.log(lines.join('\n'))
