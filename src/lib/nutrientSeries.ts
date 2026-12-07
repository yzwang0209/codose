/**
 * 通用的「营养素 × 7 天」序列与波动统计。
 *
 * 原来这套逻辑只服务维生素 K（lib/vitaminK.ts），因为只有华法林需要看稳定性。
 * 但规则表里钾 3 条、钙 5 条、铁 4 条、酪胺 4 条、酒精 3 条——这些营养素
 * 同样存在「单日超标不算事、连着几天才是事」的问题，却没有趋势视图。
 * 所以把序列构造与统计抽出来，让一周页可以按需切换营养素。
 *
 * 口径与原实现逐值一致（默认小数位 0），vitaminK.ts 只是薄薄一层包装。
 */
import { format, subDays } from 'date-fns'
import type { ISODate, Meal, NutrientKey, NutrientStats } from './types'
import { dayNutrientTotal } from './evaluate'
import { FOODS } from '../data/foods'

export const STABILITY_DAYS = 7
export const CV_LIMIT = 0.5
export const SPIKE_LIMIT = 2
export const MIN_SAMPLE_DAYS = 3

export interface DayIntake {
  date: ISODate
  value: number
  partial: boolean
}

/** 各营养素在图上保留的小数位：g 与 mg 级别差三个数量级，统一取整会把酒精抹成 0 */
export const NUTRIENT_DECIMALS: Record<NutrientKey, number> = {
  vitaminK_ug: 0,
  potassium_mg: 0,
  calcium_mg: 0,
  iron_mg: 1,
  tyramine_mg: 1,
  caffeine_mg: 0,
  alcohol_g: 1,
}

/** 以 today 结尾的 7 个日期，升序 */
export function lastSevenDays(today: ISODate): ISODate[] {
  const base = new Date(`${today}T00:00:00`)
  const out: ISODate[] = []
  for (let i = STABILITY_DAYS - 1; i >= 0; i--) {
    out.push(format(subDays(base, i), 'yyyy-MM-dd'))
  }
  return out
}

export function buildNutrientSeries(
  days: Record<ISODate, Meal[]>,
  key: NutrientKey,
  today: ISODate,
): DayIntake[] {
  return lastSevenDays(today).map((date) => {
    const meals = days[date] ?? []
    const total = dayNutrientTotal(meals, key, FOODS)
    return { date, value: total.value, partial: total.partial }
  })
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

const round = (v: number, decimals: number): number => {
  const f = 10 ** decimals
  return Math.round(v * f) / f
}

/**
 * 波动统计。
 *
 * cv 的分母按 7 天全量算（含 0 值）——「这周吃、下周不吃」正是要抓的波动，
 * 只统计有记录的天会把最严重的情况抹平。
 */
export function statsFrom(series: DayIntake[], decimals = 0): NutrientStats {
  const values = series.map((d) => d.value)
  const n = values.length
  const mean = n === 0 ? 0 : values.reduce((a, b) => a + b, 0) / n
  const variance = n === 0 ? 0 : values.reduce((a, b) => a + (b - mean) ** 2, 0) / n
  const sd = Math.sqrt(variance)
  const cv = mean > 0 ? sd / mean : 0
  const nonZero = values.filter((v) => v > 0)
  const baseline = median(nonZero)
  const todayValue = values[values.length - 1] ?? 0
  const spike = baseline > 0 ? todayValue / baseline : null
  const sampleDays = nonZero.length
  return {
    series: series.map((d) => ({ date: d.date, value: round(d.value, decimals) })),
    mean,
    sd,
    cv: Math.round(cv * 100) / 100,
    spike: spike === null ? null : Math.round(spike * 100) / 100,
    baseline,
    sampleDays,
    evaluable: sampleDays >= MIN_SAMPLE_DAYS,
  }
}

export function nutrientStats(
  days: Record<ISODate, Meal[]>,
  key: NutrientKey,
  today: ISODate,
): NutrientStats {
  return statsFrom(buildNutrientSeries(days, key, today), NUTRIENT_DECIMALS[key])
}
