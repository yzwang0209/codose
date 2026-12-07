import { describe, expect, it } from 'vitest'
import type { Meal, MealSlot, Regimen, Rule } from '../src/lib/types'
import {
  MIN_EXPOSURE,
  activeNutrientWatches,
  dayRiskOf,
  evaluateDay,
  exposureOf,
  levelOf,
  mealNutrientTotal,
  scoreOf,
} from '../src/lib/evaluate'
import { circularDelta, formatDelta, toMinutes, windowFactor } from '../src/lib/time'
import { statsFrom, stabilityNote } from '../src/lib/vitaminK'
import { RULES } from '../src/data/rules'
import { FOODS } from '../src/data/foods'
import { DRUGS } from '../src/data/drugs'
import { PRODUCTS } from '../src/data/products'

/* ------------------------------------------------------------------ */
/* 测试夹具                                                            */
/* ------------------------------------------------------------------ */

function meal(
  items: [foodId: string, grams: number][],
  time = '18:30',
  slot: MealSlot = 'dinner',
): Meal {
  return {
    id: `meal-${slot}`,
    slot,
    time,
    items: items.map(([foodId, grams], i) => ({ uid: `u${i}`, foodId, grams })),
  }
}

function regimen(drugId: string, times: string[], doseMg = 1): Regimen {
  return { id: `reg-${drugId}`, drugId, doseMg, times }
}

const testRule = (over: Partial<Rule> = {}): Rule => ({
  id: 'test-rule',
  drugId: 'simvastatin',
  driving: 'inhibitor',
  topic: '测试',
  target: { kind: 'food', foodIds: ['grapefruit'] },
  windowHours: 4,
  severity: 3,
  mechanism: '测试机制',
  advice: '测试建议',
  evidence: 'label',
  source: '测试来源',
  ...over,
})

/* ------------------------------------------------------------------ */
/* 时间工具                                                            */
/* ------------------------------------------------------------------ */

describe('时间轴计算', () => {
  it('解析 HH:mm', () => {
    expect(toMinutes('08:00')).toBe(480)
    expect(toMinutes('18:30')).toBe(1110)
    expect(Number.isNaN(toMinutes('25:00'))).toBe(true)
    expect(Number.isNaN(toMinutes('8点'))).toBe(true)
  })

  it('跨零点按环形取最近值', () => {
    // 23:00 服药，次日 07:00 早餐 → 相隔 8 小时，而不是 16 小时
    expect(circularDelta(toMinutes('07:00'), toMinutes('23:00'))).toBe(480)
    expect(circularDelta(toMinutes('23:00'), toMinutes('01:00'))).toBe(-120)
  })

  it('窗口内 T=1，窗口外线性衰减到 0', () => {
    expect(windowFactor(0, 4)).toBe(1)
    expect(windowFactor(4 * 60, 4)).toBe(1)
    expect(windowFactor(6 * 60, 4)).toBeCloseTo(0.5, 5)
    expect(windowFactor(8 * 60, 4)).toBe(0)
    expect(windowFactor(9 * 60, 4)).toBe(0)
  })

  it('方向文案', () => {
    expect(formatDelta(-150)).toBe('服药前 2 小时 30 分')
    expect(formatDelta(30)).toBe('服药后 30 分')
    expect(formatDelta(0)).toBe('同一时间')
  })
})

/* ------------------------------------------------------------------ */
/* 评分模型                                                            */
/* ------------------------------------------------------------------ */

describe('评分模型', () => {
  it('暴露度 E 上限 1.5，阈值非法时为 0', () => {
    expect(exposureOf(0, 100)).toBe(0)
    expect(exposureOf(50, 100)).toBe(0.5)
    expect(exposureOf(100, 100)).toBe(1)
    expect(exposureOf(1000, 100)).toBe(1.5)
    expect(exposureOf(10, 0)).toBe(0)
  })

  it('score 使用 min(E,1)，超过阈值不再加分', () => {
    expect(scoreOf(3, 1, 1)).toBeCloseTo(3, 6)
    expect(scoreOf(3, 1.5, 1)).toBeCloseTo(3, 6)
    expect(scoreOf(2, 0, 1)).toBeCloseTo(0.8, 6)
    expect(scoreOf(3, 1, 0)).toBeCloseTo(1.8, 6)
  })

  it('等级阈值：≥2.4 避免，≥1.4 注意，其余记录', () => {
    expect(levelOf(2.4)).toBe('avoid')
    expect(levelOf(2.39)).toBe('caution')
    expect(levelOf(1.4)).toBe('caution')
    expect(levelOf(1.39)).toBe('record')
  })

  it('2 级规则在数学上不可能变成「避免」', () => {
    expect(scoreOf(2, 1.5, 1)).toBeLessThan(2.4)
  })
})

/* ------------------------------------------------------------------ */
/* 规则引擎                                                            */
/* ------------------------------------------------------------------ */

describe('evaluateDay', () => {
  it('没有药物或没有餐次时返回空数组', () => {
    expect(evaluateDay({ meals: [meal([['spinach', 100]])], regimens: [] })).toEqual([])
    expect(evaluateDay({ meals: [], regimens: [regimen('warfarin', ['08:00'])] })).toEqual([])
  })

  it('华法林 + 100g 菠菜 = 注意（2 分），而不是「避免」', () => {
    const out = evaluateDay({
      meals: [meal([['spinach', 100]])],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(out).toHaveLength(1)
    expect(out[0].level).toBe('caution')
    expect(out[0].score).toBeCloseTo(2, 5)
    expect(out[0].intake).toBeCloseTo(483, 0)
    expect(out[0].threshold).toBe(350)
    expect(out[0].deltaMinutes).toBe(630)
  })

  it('辛伐他汀 + 半个西柚 = 避免（3 分）', () => {
    const out = evaluateDay({
      meals: [meal([['grapefruit', 150]])],
      regimens: [regimen('simvastatin', ['21:00'])],
    })
    expect(out).toHaveLength(1)
    expect(out[0].level).toBe('avoid')
    expect(out[0].score).toBeCloseTo(3, 5)
    expect(out[0].intake).toBeCloseTo(1, 5)
    expect(out[0].unit).toBe('份')
  })

  it('食物类规则按「几份」累加：半份 + 半杯 = 1 份', () => {
    const out = evaluateDay(
      {
        meals: [meal([['grapefruit', 75], ['grapefruit-juice', 100]])],
        regimens: [regimen('simvastatin', ['21:00'])],
      },
      {
        rules: [
          testRule({ target: { kind: 'food', foodIds: ['grapefruit', 'grapefruit-juice'] } }),
        ],
      },
    )
    expect(out[0].intake).toBeCloseTo(1, 5)
    expect(out[0].exposure).toBeCloseTo(1, 5)
  })

  it('超出时间窗 1 倍距离后不再提示', () => {
    const inWindow = evaluateDay(
      {
        meals: [meal([['grapefruit', 150]], '18:00')],
        regimens: [regimen('simvastatin', ['20:00'])],
      },
      { rules: [testRule()] },
    )
    expect(inWindow).toHaveLength(1)
    expect(inWindow[0].timeFactor).toBe(1)

    const tooFar = evaluateDay(
      {
        meals: [meal([['grapefruit', 150]], '12:00')],
        regimens: [regimen('simvastatin', ['20:00'])],
      },
      { rules: [testRule()] },
    )
    expect(tooFar).toHaveLength(0)
  })

  it('窗口边缘按衰减给分', () => {
    const out = evaluateDay(
      {
        meals: [meal([['grapefruit', 150]], '14:00')],
        regimens: [regimen('simvastatin', ['20:00'])],
      },
      { rules: [testRule()] },
    )
    expect(out[0].timeFactor).toBeCloseTo(0.5, 5)
    expect(out[0].score).toBeCloseTo(2.4, 5)
    expect(out[0].level).toBe('avoid')
  })

  it('跨零点：23:00 服药与次日 07:00 早餐仍在 8 小时窗口内', () => {
    const out = evaluateDay(
      {
        meals: [meal([['grapefruit', 150]], '07:00')],
        regimens: [regimen('simvastatin', ['23:00'])],
      },
      { rules: [testRule({ windowHours: 10 })] },
    )
    expect(out).toHaveLength(1)
    expect(out[0].deltaMinutes).toBe(480)
    expect(out[0].timeFactor).toBe(1)
  })

  it('同一条规则 + 同一餐，只保留离服药最近的那次', () => {
    const out = evaluateDay({
      meals: [meal([['spinach', 100]], '18:30')],
      regimens: [regimen('warfarin', ['08:00', '20:00'])],
    })
    expect(out).toHaveLength(1)
    expect(out[0].doseTime).toBe('20:00')
    expect(out[0].deltaMinutes).toBe(-90)
  })

  it('营养素有缺失值时只累加已收录的部分，并标记 partialData', () => {
    // 莲藕的维生素 K 为 null
    const onlyMissing = evaluateDay({
      meals: [meal([['lotus', 100]])],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(onlyMissing).toHaveLength(0)

    const mixed = evaluateDay({
      meals: [meal([['spinach', 100], ['lotus', 100]])],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(mixed).toHaveLength(1)
    expect(mixed[0].partialData).toBe(true)
    expect(mixed[0].intake).toBeCloseTo(483, 0)
  })

  it('低于阈值 5% 的微量暴露不生成提示', () => {
    const out = evaluateDay({
      meals: [meal([['milk', 240]], '07:30', 'breakfast')],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(out).toHaveLength(0)
    const e = exposureOf(1.17, 350)
    expect(e).toBeLessThan(MIN_EXPOSURE)
  })

  it('酪胺按剂量阈值判定：20g 腐乳即超标', () => {
    const out = evaluateDay({
      meals: [meal([['furu', 20]], '18:30')],
      regimens: [regimen('phenelzine', ['18:00'])],
    })
    expect(out).toHaveLength(1)
    expect(out[0].intake).toBeCloseTo(7, 5)
    expect(out[0].level).toBe('avoid')
  })

  it('同一餐同一批食物命中多条规则时，只留分数最高的一条', () => {
    // 纳豆同时命中「纳豆 MK-7」（3 级）与「维生素 K 负荷」（2 级）
    const out = evaluateDay({
      meals: [meal([['natto', 50]])],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(out).toHaveLength(1)
    expect(out[0].ruleId).toBe('warfarin-natto')
    expect(out[0].level).toBe('avoid')
  })

  it('结果按分数降序，同分按餐次时间升序', () => {
    const out = evaluateDay({
      meals: [
        meal([['spinach', 100]], '12:00', 'lunch'),
        meal([['spinach', 200]], '18:30', 'dinner'),
      ],
      regimens: [regimen('warfarin', ['08:00'])],
    })
    expect(out.length).toBeGreaterThan(1)
    const scores = out.map((f) => f.score)
    expect([...scores].sort((a, b) => b - a)).toEqual(scores)
  })

  it('每个 finding 的评分可由字段复算', () => {
    const out = evaluateDay({
      meals: [meal([['spinach', 130], ['grapefruit', 150]])],
      regimens: [regimen('warfarin', ['08:00']), regimen('simvastatin', ['21:00'])],
    })
    for (const f of out) {
      expect(f.score).toBeCloseTo(
        f.severity * (0.6 * Math.min(f.exposure, 1) + 0.4 * f.timeFactor),
        2,
      )
    }
  })

  it('格列本脲 + 一杯红酒 = 注意（低血糖）', () => {
    // 200g 红酒约 24g 酒精，超过 15g 阈值；服药与晚餐相隔 1 小时，在 4h 窗口内
    const out = evaluateDay({
      meals: [meal([['wine', 200]], '19:00')],
      regimens: [regimen('glyburide', ['18:00'], 2.5)],
    })
    expect(out).toHaveLength(1)
    expect(out[0].ruleId).toBe('glyburide-alcohol')
    expect(out[0].level).toBe('caution')
    expect(out[0].severity).toBe(2)
  })

  it('维拉帕米同服西柚与酒精各触发一条，互不合并', () => {
    const out = evaluateDay({
      meals: [meal([['grapefruit', 150], ['wine', 200]], '19:00')],
      regimens: [regimen('verapamil', ['18:00'], 40)],
    })
    const ids = out.map((f) => f.ruleId).sort()
    expect(ids).toEqual(['verapamil-alcohol', 'verapamil-grapefruit'])
  })
})

/* ------------------------------------------------------------------ */
/* 风险与营养                                                          */
/* ------------------------------------------------------------------ */

describe('dayRisk 与营养合计', () => {
  it('存在「避免」级冲突时，日风险不低于「建议调整」区间', () => {
    const risk = dayRiskOf([
      { score: 3, level: 'avoid' } as never,
      { score: 1.2, level: 'record' } as never,
    ])
    // 公式原值 3×20+2=62，但必须与卡片等级一致 → 抬到 65
    expect(risk.score).toBe(65)
    expect(risk.band).toBe('adjust')
  })

  it('存在「注意」级冲突时，日风险不低于 35', () => {
    const risk = dayRiskOf([{ score: 1.4, level: 'caution' } as never])
    expect(risk.score).toBe(35)
    expect(risk.band).toBe('watch')
  })

  it('全是「记录」级时不抬升，按公式计算', () => {
    const risk = dayRiskOf([{ score: 1.2, level: 'record' } as never])
    expect(risk.score).toBe(26)
    expect(risk.band).toBe('low')
  })

  it('无提示时为低风险 0 分', () => {
    const risk = dayRiskOf([])
    expect(risk.score).toBe(0)
    expect(risk.band).toBe('low')
  })

  it('营养合计跳过 null，并把参与项列出来', () => {
    const total = mealNutrientTotal(meal([['spinach', 100], ['lotus', 50]]), 'vitaminK_ug')
    expect(total.value).toBeCloseTo(483, 0)
    expect(total.partial).toBe(true)
    expect(total.contributors).toContain('菠菜')
  })
})

/* ------------------------------------------------------------------ */
/* 维生素 K 稳定性                                                     */
/* ------------------------------------------------------------------ */

describe('维生素 K 稳定性', () => {
  const series = (values: number[]) =>
    values.map((value, i) => ({
      date: `2026-11-${String(11 + i).padStart(2, '0')}`,
      value,
      partial: false,
    }))

  it('记录不足 3 天时不评估', () => {
    const stats = statsFrom(series([0, 0, 0, 0, 0, 120, 0]))
    expect(stats.sampleDays).toBe(1)
    expect(stats.evaluable).toBe(false)
    expect(stabilityNote(stats).status).toBe('insufficient')
  })

  it('CV 与 spike 按公式计算', () => {
    const stats = statsFrom(series([100, 100, 100, 100, 100, 100, 300]))
    expect(stats.mean).toBeCloseTo(128.57, 1)
    expect(stats.spike).toBeCloseTo(3, 2)
    expect(stats.evaluable).toBe(true)
    const note = stabilityNote(stats)
    expect(note.status).toBe('volatile')
    // 文案是「保持稳定」，不是「停止食用」
    expect(note.title).not.toContain('禁止')
    expect(note.action).toContain('分量')
  })

  it('7 天完全一致时判为稳定', () => {
    const stats = statsFrom(series([200, 200, 200, 200, 200, 200, 200]))
    expect(stats.cv).toBe(0)
    expect(stats.spike).toBe(1)
    expect(stabilityNote(stats).status).toBe('steady')
  })

  it('基数为 0 时 spike 返回 null，而不是 Infinity', () => {
    const stats = statsFrom(series([0, 0, 0, 0, 0, 0, 0]))
    expect(stats.spike).toBeNull()
    expect(stats.evaluable).toBe(false)
  })
})

/* ------------------------------------------------------------------ */
/* 数据完整性                                                          */
/* ------------------------------------------------------------------ */

describe('数据契约', () => {
  it('规则引用的药物与食物都存在', () => {
    const foodIds = new Set(FOODS.map((f) => f.id))
    for (const rule of RULES) {
      if (rule.target.kind === 'food') {
        for (const id of rule.target.foodIds) {
          expect(foodIds.has(id), `${rule.id} 引用了不存在的食物 ${id}`).toBe(true)
        }
      }
    }
  })

  it('食物 id 唯一，且每项都有一份份量', () => {
    const ids = FOODS.map((f) => f.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const f of FOODS) {
      expect(f.portion.length, `${f.name} 缺少份量定义`).toBeGreaterThan(0)
      expect(f.portion[0].grams).toBeGreaterThan(0)
    }
  })

  it('营养监测条只包含当前用药涉及的营养素', () => {
    const watches = activeNutrientWatches([regimen('warfarin', ['08:00'])])
    expect(watches.map((w) => w.nutrient)).toContain('vitaminK_ug')
    expect(watches.map((w) => w.nutrient)).not.toContain('tyramine_mg')
  })

  it('规则数量不再锁死，但每条都必须有出处与明确的药物归属', () => {
    expect(RULES.length).toBeGreaterThanOrEqual(30)
    const ids = RULES.map((r) => r.id)
    expect(new Set(ids).size).toBe(ids.length)
    const drugIds = new Set(DRUGS.map((d) => d.id))
    for (const rule of RULES) {
      expect(drugIds.has(rule.drugId), `${rule.id} 引用了不存在的药物 ${rule.drugId}`).toBe(true)
      expect(rule.source.length, `${rule.id} 缺少来源`).toBeGreaterThan(6)
      expect(rule.mechanism.length, `${rule.id} 缺少机制说明`).toBeGreaterThan(10)
      expect([1, 2, 3]).toContain(rule.severity)
    }
  })

  it('每个商品药的成分都能追溯到药物 id 或标注为未收录', () => {
    const drugIds = new Set(DRUGS.map((d) => d.id))
    for (const product of PRODUCTS) {
      expect(product.ingredients.length, `${product.name} 没有成分`).toBeGreaterThan(0)
      const compiled = product.ingredients.filter(
        (i) => i.kind === 'drug' && drugIds.has(i.drugId),
      )
      const others = product.ingredients.filter((i) => i.kind === 'other')
      expect(
        compiled.length + others.length,
        `${product.name} 有指向不存在药物的成分`,
      ).toBe(product.ingredients.length)
    }
  })
})
