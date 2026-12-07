/**
 * 规则引擎（纯函数，无副作用、无 DOM）。
 *
 * 暴露度模型（与 docs/architecture.md 一致）
 *   E = clamp(intake / threshold, 0, 1.5)
 *   T = 1,                       |Δt| ≤ w
 *     = max(0, 1-(|Δt|-w)/w),    otherwise
 *   score = severity × (0.6 × min(E,1) + 0.4 × T)
 *
 * 食物类规则（kind: 'food' / 'group'）的 intake 用「份数」表示：
 *   份数 = Σ(克数 / 该食物一份的克数)，threshold 固定为 1 份。
 * 这样「半个西柚」与「一杯西柚汁」可以相加，也不会因为份量口径不同而失真。
 */
import { FOODS } from '../data/foods'
import { RULES } from '../data/rules'
import { DRUG_BY_ID } from '../data/drugs'
import type {
  DayRisk,
  Food,
  Finding,
  Level,
  Meal,
  NutrientKey,
  Regimen,
  Rule,
  Severity,
} from './types'
import { circularDelta, toMinutes, windowFactor } from './time'
import { NUTRIENT_META } from './format'

export const EXPOSURE_CAP = 1.5
export const AVOID_THRESHOLD = 2.4
export const CAUTION_THRESHOLD = 1.4

/**
 * 低于阈值 5% 的暴露不生成提示。
 * 例：早餐鸡蛋 + 牛奶 + 玉米合计 1µg 维生素 K，占 350µg 的 0.3%，
 * 数学上会得到 0.8 分的「记录」，但没有信息量，只剩噪声。
 */
export const MIN_EXPOSURE = 0.05

export function clamp(value: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, value))
}

/** 剂量暴露度 E */
export function exposureOf(intake: number, threshold: number): number {
  if (!Number.isFinite(intake) || !Number.isFinite(threshold) || threshold <= 0) return 0
  if (intake <= 0) return 0
  return clamp(intake / threshold, 0, EXPOSURE_CAP)
}

/** 综合评分 */
export function scoreOf(severity: Severity, exposure: number, timeFactor: number): number {
  return severity * (0.6 * Math.min(exposure, 1) + 0.4 * timeFactor)
}

export function levelOf(score: number): Level {
  if (score >= AVOID_THRESHOLD) return 'avoid'
  if (score >= CAUTION_THRESHOLD) return 'caution'
  return 'record'
}

const LEVEL_WEIGHT: Record<Level, number> = { avoid: 3, caution: 2, record: 1 }

/* ------------------------------------------------------------------ */
/* 单餐营养合计                                                        */
/* ------------------------------------------------------------------ */

export interface NutrientTotal {
  value: number
  /** 是否有「未收录」的食材参与，值只是下限 */
  partial: boolean
  contributors: string[]
}

export function mealNutrientTotal(
  meal: Meal,
  nutrient: NutrientKey,
  foods: Food[] = FOODS,
): NutrientTotal {
  const byId = new Map(foods.map((f) => [f.id, f]))
  let value = 0
  let partial = false
  const contributors: string[] = []
  for (const item of meal.items) {
    const food = byId.get(item.foodId)
    if (!food) continue
    const per = food.per100g[nutrient]
    if (per === null) {
      if (item.grams > 0) partial = true
      continue
    }
    const amount = (item.grams / 100) * per
    if (amount > 0) {
      value += amount
      contributors.push(food.name)
    }
  }
  return { value, partial, contributors }
}

/** 一天内某营养素的总摄入 */
export function dayNutrientTotal(
  meals: Meal[],
  nutrient: NutrientKey,
  foods: Food[] = FOODS,
): NutrientTotal {
  let value = 0
  let partial = false
  for (const meal of meals) {
    const t = mealNutrientTotal(meal, nutrient, foods)
    value += t.value
    partial = partial || t.partial
  }
  return { value, partial, contributors: [] }
}

/* ------------------------------------------------------------------ */
/* 规则命中                                                            */
/* ------------------------------------------------------------------ */

interface Candidate {
  finding: Finding
  distance: number
}

interface Aggregate {
  intake: number
  threshold: number
  unit: string
  partial: boolean
  foodIds: string[]
  foodNames: string[]
  hit: boolean
}

function aggregateFor(
  rule: Rule,
  meal: Meal,
  byId: Map<string, Food>,
): Aggregate {
  const agg: Aggregate = {
    intake: 0,
    threshold: 1,
    unit: '份',
    partial: false,
    foodIds: [],
    foodNames: [],
    hit: false,
  }

  if (rule.target.kind === 'nutrient') {
    const { nutrient, threshold, unit } = rule.target
    agg.threshold = threshold
    agg.unit = unit
    let value = 0
    for (const item of meal.items) {
      const food = byId.get(item.foodId)
      if (!food || item.grams <= 0) continue
      const per = food.per100g[nutrient]
      if (per === null) {
        agg.partial = true
        continue
      }
      const amount = (item.grams / 100) * per
      if (amount > 0) {
        value += amount
        agg.foodIds.push(food.id)
        agg.foodNames.push(food.name)
      }
    }
    agg.intake = value
    agg.hit = value > 0
    return agg
  }

  let portions = 0
  for (const item of meal.items) {
    const food = byId.get(item.foodId)
    if (!food || item.grams <= 0) continue
    const matched =
      rule.target.kind === 'food'
        ? rule.target.foodIds.includes(food.id)
        : food.group === rule.target.group
    if (!matched) continue
    const ref = food.portion[0]?.grams ?? 100
    portions += item.grams / ref
    agg.foodIds.push(food.id)
    agg.foodNames.push(food.name)
  }
  agg.intake = portions
  agg.hit = portions > 0
  return agg
}

export interface EvaluateInput {
  meals: Meal[]
  regimens: Regimen[]
}

export interface EvaluateOptions {
  foods?: Food[]
  rules?: Rule[]
}

/** 一天的全部冲突，按分数降序 */
export function evaluateDay(
  input: EvaluateInput,
  options: EvaluateOptions = {},
): Finding[] {
  const foods = options.foods ?? FOODS
  const rules = options.rules ?? RULES
  const byId = new Map(foods.map((f) => [f.id, f]))
  const rulesByDrug = new Map<string, Rule[]>()
  for (const r of rules) {
    const list = rulesByDrug.get(r.drugId) ?? []
    list.push(r)
    rulesByDrug.set(r.drugId, list)
  }

  const best = new Map<string, Candidate>()

  for (const regimen of input.regimens) {
    const drugRules = rulesByDrug.get(regimen.drugId)
    if (!drugRules || drugRules.length === 0) continue
    const drug = DRUG_BY_ID[regimen.drugId]
    if (!drug) continue

    for (const doseTime of regimen.times) {
      const doseMinutes = toMinutes(doseTime)
      if (!Number.isFinite(doseMinutes)) continue

      for (const meal of input.meals) {
        const mealMinutes = toMinutes(meal.time)
        if (!Number.isFinite(mealMinutes)) continue
        if (meal.items.length === 0) continue

        const delta = circularDelta(mealMinutes, doseMinutes)

        for (const rule of drugRules) {
          const agg = aggregateFor(rule, meal, byId)
          if (!agg.hit) continue

          const t = windowFactor(delta, rule.windowHours)
          if (t <= 0) continue

          const e = exposureOf(agg.intake, agg.threshold)
          if (e < MIN_EXPOSURE) continue
          const score = scoreOf(rule.severity, e, t)
          const key = `${rule.id}::${meal.id}`
          const prev = best.get(key)
          // 同一条规则 + 同一餐：只保留离服药最近的那次
          if (prev && Math.abs(prev.distance) <= Math.abs(delta)) continue

          const finding: Finding = {
            id: key,
            ruleId: rule.id,
            origin: 'rule',
            drugId: rule.drugId,
            drugName: drug.name,
            topic: rule.topic,
            foodIds: agg.foodIds,
            foodNames: agg.foodNames,
            mealId: meal.id,
            mealSlot: meal.slot,
            mealTime: meal.time,
            doseTime,
            deltaMinutes: delta,
            intake: round(agg.intake),
            threshold: agg.threshold,
            unit: agg.unit,
            exposure: round(e, 3),
            timeFactor: round(t, 3),
            score: round(score, 3),
            severity: rule.severity,
            level: levelOf(score),
            mechanism: rule.mechanism,
            advice: rule.advice,
            evidence: rule.evidence,
            source: rule.source,
            partialData: agg.partial,
          }
          best.set(key, { finding, distance: delta })
        }
      }
    }
  }

  const sorted = [...best.values()]
    .map((c) => c.finding)
    .sort(
      (a, b) =>
        b.score - a.score ||
        LEVEL_WEIGHT[b.level] - LEVEL_WEIGHT[a.level] ||
        toMinutes(a.mealTime) - toMinutes(b.mealTime) ||
        a.drugName.localeCompare(b.drugName, 'zh-CN'),
    )

  /*
   * 同一餐、同一药、同一批食物只保留分数最高的一条。
   * 典型例子：50g 纳豆会同时命中「纳豆 MK-7」与「维生素 K 负荷」，
   * 两条卡片说的是同一件事，留高分那条即可。
   */
  const unique = new Map<string, Finding>()
  for (const f of sorted) {
    const key = `${f.drugId}::${f.mealId}::${[...f.foodIds].sort().join(',')}`
    const prev = unique.get(key)
    if (!prev || f.score > prev.score) unique.set(key, f)
  }

  return [...unique.values()].sort(
    (a, b) =>
      b.score - a.score ||
      LEVEL_WEIGHT[b.level] - LEVEL_WEIGHT[a.level] ||
      toMinutes(a.mealTime) - toMinutes(b.mealTime) ||
      a.drugName.localeCompare(b.drugName, 'zh-CN'),
  )
}

function round(value: number, decimals = 1): number {
  const p = 10 ** decimals
  return Math.round(value * p) / p
}

/* ------------------------------------------------------------------ */
/* 今日风险                                                            */
/* ------------------------------------------------------------------ */

export const RISK_BANDS: { max: number; band: DayRisk['band']; label: string }[] = [
  { max: 35, band: 'low', label: '低' },
  { max: 65, band: 'watch', label: '需要注意' },
  { max: 101, band: 'adjust', label: '建议调整' },
]

/** dayRisk = max(score)×20 + min(count,5)×2，上限 100；并按最高冲突等级设下限 */
export function dayRiskOf(findings: Finding[]): DayRisk {
  if (findings.length === 0) {
    return { score: 0, band: 'low', label: '低', maxScore: 0, count: 0 }
  }
  const maxScore = Math.max(...findings.map((f) => f.score))
  const count = findings.length
  const raw = Math.round(maxScore * 20 + Math.min(count, 5) * 2)

  /*
   * 分数是连续的，冲突等级是分段的，两套阈值各算各的会打架：
   * 单条 3.0 分原本得 62（落在「注意」区间），卡片却写着「避免」。
   * 这里给分数加一个等级下限——存在「避免」时不低于 65，存在「注意」时不低于 35，
   * 让顶部标签与卡片等级不再互相矛盾。分数因此不再纯粹由公式决定，这是有意的取舍。
   */
  const hasAvoid = findings.some((f) => f.level === 'avoid')
  const hasCaution = findings.some((f) => f.level === 'caution')
  const floor = hasAvoid ? 65 : hasCaution ? 35 : 0
  const score = Math.min(100, Math.max(floor, raw))
  const band = RISK_BANDS.find((b) => score < b.max) ?? RISK_BANDS[RISK_BANDS.length - 1]
  return { score, band: band.band, label: band.label, maxScore, count }
}

/* ------------------------------------------------------------------ */
/* 营养监测条                                                          */
/* ------------------------------------------------------------------ */

export interface NutrientWatch {
  nutrient: NutrientKey
  label: string
  unit: string
  decimals: number
  threshold: number
  topic: string
  drugNames: string[]
}

/**
 * 当前用药方案下，需要展示的营养素阈值。
 * 同一营养素有多条规则时取最严格的阈值（最小值），并合并药物名。
 */
export function activeNutrientWatches(regimens: Regimen[], rules: Rule[] = RULES): NutrientWatch[] {
  const drugIds = new Set(regimens.map((r) => r.drugId))
  const map = new Map<NutrientKey, NutrientWatch>()
  for (const rule of rules) {
    if (!drugIds.has(rule.drugId)) continue
    if (rule.target.kind !== 'nutrient') continue
    const { nutrient, threshold, unit } = rule.target
    const meta = NUTRIENT_META[nutrient]
    const drugName = DRUG_BY_ID[rule.drugId]?.name ?? rule.drugId
    const exists = map.get(nutrient)
    if (!exists) {
      map.set(nutrient, {
        nutrient,
        label: meta.label,
        unit,
        decimals: meta.decimals,
        threshold,
        topic: rule.topic,
        drugNames: [drugName],
      })
    } else {
      exists.threshold = Math.min(exists.threshold, threshold)
      if (!exists.drugNames.includes(drugName)) exists.drugNames.push(drugName)
    }
  }
  return [...map.values()]
}

/** 时间轴上需要高亮的食材：mealId + foodId */
export function implicatedFoodKeys(findings: Finding[]): Set<string> {
  const set = new Set<string>()
  for (const f of findings) {
    for (const foodId of f.foodIds) set.add(`${f.mealId}:${foodId}`)
  }
  return set
}

/** 某餐的冲突数，用于时间轴节点角标 */
export function findingsByMeal(findings: Finding[]): Map<string, Finding[]> {
  const map = new Map<string, Finding[]>()
  for (const f of findings) {
    const list = map.get(f.mealId) ?? []
    list.push(f)
    map.set(f.mealId, list)
  }
  return map
}
