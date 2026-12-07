/** 展示层格式化：数字、单位、标签。所有数字统一等宽字体呈现。 */
import type { Evidence, Level, NutrientKey, Severity } from './types'

export const LEVEL_LABEL: Record<Level, string> = {
  avoid: '避免',
  caution: '注意',
  record: '记录',
}

export const LEVEL_HINT: Record<Level, string> = {
  avoid: '这顿饭与药物存在明确冲突',
  caution: '可能影响药效或吸收',
  record: '已记录，暂无需处理',
}

export const SEVERITY_LABEL: Record<Severity, string> = {
  1: '记录',
  2: '注意',
  3: '避免',
}

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  label: '说明书',
  literature: '临床文献',
  consensus: '专家共识',
}

export const NUTRIENT_META: Record<
  NutrientKey,
  { label: string; unit: string; decimals: number }
> = {
  vitaminK_ug: { label: '维生素 K', unit: 'µg', decimals: 0 },
  potassium_mg: { label: '钾', unit: 'mg', decimals: 0 },
  calcium_mg: { label: '钙', unit: 'mg', decimals: 0 },
  iron_mg: { label: '铁', unit: 'mg', decimals: 1 },
  tyramine_mg: { label: '酪胺', unit: 'mg', decimals: 1 },
  caffeine_mg: { label: '咖啡因', unit: 'mg', decimals: 0 },
  alcohol_g: { label: '酒精', unit: 'g', decimals: 1 },
}

/** 营养素数值：null 一律显示「未收录」，绝不显示 0 */
export function formatNutrient(
  value: number | null,
  nutrient: NutrientKey,
): string {
  if (value === null || !Number.isFinite(value)) return '未收录'
  const { decimals, unit } = NUTRIENT_META[nutrient]
  return `${formatNumber(value, decimals)} ${unit}`
}

export function formatNumber(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('zh-CN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })
}

/** 毫摩尔不需要；这里只处理通用单位 */
export function withUnit(value: number, unit: string, decimals = 0): string {
  return `${formatNumber(value, decimals)}${unit === 'µg' ? ' ' : ' '}${unit}`
}

/** 剂量：3mg / 0.5mg，避免 3.0mg 这种冗余 */
export function formatDose(mg: number): string {
  const decimals = Number.isInteger(mg) ? 0 : mg < 1 ? 2 : 1
  return `${formatNumber(mg, decimals)} mg`
}

/** "2026-11-17" → "11/17" */
export function shortDate(iso: string): string {
  const [, m, d] = iso.split('-')
  if (!m || !d) return iso
  return `${Number(m)}/${Number(d)}`
}

export const WEEKDAY = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']

export const MEAL_LABEL: Record<string, string> = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
}

/**
 * 营养素数值（带单位）。
 * 小于 10 的值多给一位小数——0.3µg 显示成「0µg」会变成错误信息。
 */
export function formatNutrientValue(value: number, nutrient: NutrientKey): string {
  const meta = NUTRIENT_META[nutrient]
  const decimals = value > 0 && value < 10 ? Math.max(meta.decimals, 1) : meta.decimals
  return `${formatNumber(value, decimals)} ${meta.unit}`
}

/** 数值本身，规则同 formatNutrientValue */
export function nutrientDecimals(value: number, nutrient: NutrientKey): number {
  const meta = NUTRIENT_META[nutrient]
  return value > 0 && value < 10 ? Math.max(meta.decimals, 1) : meta.decimals
}

/** 百分比展示，用于营养微条 */
export function percentOf(value: number, threshold: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(threshold) || threshold <= 0) return 0
  return (value / threshold) * 100
}
