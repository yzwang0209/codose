/**
 * 维生素 K 稳定性模型（项目招牌）。
 *
 *   dailyK   = Σ (克数 / 100) × vitaminK_ug
 *   baseline = median(最近 7 天非零摄入)
 *   cv       = sd / mean（分母按 7 天计，含 0 值——「这周吃、下周不吃」正是要抓的波动）
 *   spike    = 今日 / baseline
 *
 * 判定：cv > 0.5 或 spike > 2 → 波动过大；非零记录不足 3 天 → 不评估，不猜。
 *
 * 序列构造与统计已抽到 lib/nutrientSeries.ts，这里只剩维生素 K 专属的判定文案。
 */
import type { ISODate, Meal, VitaminKStats } from './types'
import {
  CV_LIMIT,
  MIN_SAMPLE_DAYS,
  SPIKE_LIMIT,
  STABILITY_DAYS,
  buildNutrientSeries,
  lastSevenDays,
  statsFrom as statsFromSeries,
} from './nutrientSeries'
import type { DayIntake } from './nutrientSeries'
import { formatNumber } from './format'

export { STABILITY_DAYS, CV_LIMIT, SPIKE_LIMIT, MIN_SAMPLE_DAYS, lastSevenDays }
export type { DayIntake }

export function buildSeries(days: Record<ISODate, Meal[]>, today: ISODate): DayIntake[] {
  return buildNutrientSeries(days, 'vitaminK_ug', today)
}

export function statsFrom(series: DayIntake[]): VitaminKStats {
  return statsFromSeries(series, 0)
}

export function vitaminKStats(days: Record<ISODate, Meal[]>, today: ISODate): VitaminKStats {
  return statsFrom(buildSeries(days, today))
}

export type StabilityStatus = 'steady' | 'volatile' | 'insufficient'

export interface StabilityNote {
  status: StabilityStatus
  /** 卡片角标文字：稳定 / 波动过大 / 记录不足 */
  badge: string
  title: string
  body: string
  /** 建议动作，必须是「怎么做」 */
  action: string
  stats: VitaminKStats
}

/**
 * 生成稳定性提示。
 * 注意文案：即使判定为「波动过大」，也不说「停止食用」，只说「保持稳定」。
 */
export function stabilityNote(stats: VitaminKStats): StabilityNote {
  if (!stats.evaluable) {
    return {
      status: 'insufficient',
      badge: '记录不足',
      title: '记录不足，暂不评估',
      body: `近 7 天只有 ${stats.sampleDays} 天有含维生素 K 的饮食记录。少于 ${MIN_SAMPLE_DAYS} 天时，任何「稳定/不稳定」的判断都不成立。`,
      action: '再记录两三天绿叶菜或豆制品的分量，这里就会给出波动指标。',
      stats,
    }
  }

  const cvHigh = stats.cv > CV_LIMIT
  const spikeHigh = stats.spike !== null && stats.spike > SPIKE_LIMIT

  if (cvHigh || spikeHigh) {
    const reasons: string[] = []
    if (cvHigh) reasons.push(`变异系数 CV ${formatNumber(stats.cv, 2)}（参考 < ${CV_LIMIT}）`)
    if (spikeHigh && stats.spike !== null) {
      reasons.push(`今日是近 7 天基线的 ${formatNumber(stats.spike, 2)} 倍（参考 < ${SPIKE_LIMIT}）`)
    }
    return {
      status: 'volatile',
      badge: '波动过大',
      title: '近 7 天维生素 K 摄入波动较大',
      body: `${reasons.join('；')}。华法林看的是稳定，不是越低越好——骤增骤减都会让 INR 漂移。`,
      action: '把绿叶菜分成每天相近的分量，别「攒着吃」；下一次复查时把最近的饮食变化告诉医生。',
      stats,
    }
  }

  return {
    status: 'steady',
    badge: '稳定',
    title: '近 7 天维生素 K 摄入较稳定',
    body: `CV ${formatNumber(stats.cv, 2)}，今日为基线的 ${stats.spike === null ? '—' : formatNumber(stats.spike, 2)} 倍，均在参考范围内。`,
    action: '保持现在的分量与频率即可，不需要刻意减少绿叶菜。',
    stats,
  }
}
