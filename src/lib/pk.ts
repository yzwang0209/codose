/**
 * 一室药代动力学（oral one-compartment）辅助模型。
 *
 * 用途不是替代规则评分，而是给「时间窗」一个可计算的依据：
 *   - 由说明书半衰期 t½ 与达峰时间 Tmax 反解吸收速率 ka；
 *   - 得到归一化浓度 C(t)/Cmax；
 *   - 求「浓度降到峰值 20%」的时点 t20，用来审计规则窗口是否偏宽或偏窄。
 *
 * 模型假设（写进论文的方法与局限）
 *   - 一室、一级吸收与一级消除、单次给药；
 *   - 不考虑食物对吸收速率的影响、不考虑蛋白结合与组织分布；
 *   - 多剂量时的谷浓度用稳态近似 trough/Cmax ≈ e^(-ke·τ)。
 * 这些假设足以做「窗口量级审计」，不足以做剂量个体化预测——后者交给 IWPC 模型。
 */
import type { Drug } from './types'

export interface PkProfile {
  halfLifeHours: number
  tmaxHours: number
}

/** 消除速率常数 ke = ln2 / t½（1/h） */
export function eliminationRate(halfLifeHours: number): number {
  if (!Number.isFinite(halfLifeHours) || halfLifeHours <= 0) return NaN
  return Math.LN2 / halfLifeHours
}

/**
 * 由 Tmax 与 t½ 反解吸收速率 ka。
 *
 * 一室一级吸收的达峰时间满足 Tmax = ln(ka/ke) / (ka − ke)，要求 ka > ke。
 * 该式对 ka 单调，用二分法求解；无解时退化为 ka = 3·ke（快速吸收近似）。
 */
export function absorptionRate(profile: PkProfile): number {
  const ke = eliminationRate(profile.halfLifeHours)
  if (!Number.isFinite(ke) || ke <= 0) return NaN
  const tmax = profile.tmaxHours
  if (!Number.isFinite(tmax) || tmax <= 0) return 3 * ke

  const f = (ka: number) => Math.log(ka / ke) / (ka - ke) - tmax
  let lo = ke * (1 + 1e-6)
  let hi = Math.max(ke * 50, 10)
  // 若 Tmax 小于 1/ke 的下界，说明吸收极快，直接放大上界
  while (f(hi) > 0 && hi < 1e4) hi *= 2
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (f(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/** 未归一化的浓度：C(t) ∝ ka/(ka−ke) · (e^(−ke·t) − e^(−ka·t)) */
function rawConcentration(ka: number, ke: number, hours: number): number {
  return (ka / (ka - ke)) * (Math.exp(-ke * hours) - Math.exp(-ka * hours))
}

/** 峰值（t = Tmax 处），用于归一化 */
export function peakConcentration(profile: PkProfile): number {
  const ke = eliminationRate(profile.halfLifeHours)
  const ka = absorptionRate(profile)
  if (!Number.isFinite(ka) || !Number.isFinite(ke)) return NaN
  return rawConcentration(ka, ke, profile.tmaxHours)
}

/** 归一化浓度 C(t)/Cmax，取值 [0,1]；t 为距给药的小时数（环形取最近值后传入） */
export function concentrationAt(profile: PkProfile, hours: number): number {
  if (!Number.isFinite(hours) || hours < 0) return 0
  const ke = eliminationRate(profile.halfLifeHours)
  const ka = absorptionRate(profile)
  if (!Number.isFinite(ka) || !Number.isFinite(ke)) return 0
  const peak = rawConcentration(ka, ke, profile.tmaxHours)
  if (!Number.isFinite(peak) || peak <= 0) return 0
  return Math.min(1, Math.max(0, rawConcentration(ka, ke, hours) / peak))
}

/**
 * 浓度从峰值衰减到 fraction 所需的时点（小时，自给药起算）。
 * 在 [Tmax, Tmax + 10·t½] 上二分，保证落在消除段。
 */
export function timeToFraction(profile: PkProfile, fraction = 0.2): number | null {
  if (!(fraction > 0 && fraction < 1)) return null
  const tmax = profile.tmaxHours
  let lo = tmax
  let hi = tmax + 10 * profile.halfLifeHours
  if (concentrationAt(profile, hi) > fraction) return null
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2
    if (concentrationAt(profile, mid) > fraction) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

/**
 * 多剂量稳态下的谷/峰比 ≈ e^(−ke·τ)。
 * τ = 24h、t½ = 40h 时约 0.66，说明「隔一天吃药」并不会把浓度清空——
 * 这是长半衰期药物不宜用「错开几小时」处理相互作用的定量理由。
 */
export function steadyStateTroughRatio(profile: PkProfile, intervalHours: number): number {
  const ke = eliminationRate(profile.halfLifeHours)
  if (!Number.isFinite(ke) || !Number.isFinite(intervalHours) || intervalHours <= 0) return NaN
  return Math.exp(-ke * intervalHours)
}

export type WindowVerdict = 'conservative' | 'comparable' | 'tight'

export interface WindowAudit {
  /** 规则声明的时间窗（小时） */
  windowHours: number
  /** 浓度降至峰值 20% 的时点（小时） */
  t20Hours: number | null
  /** 规则窗 / t20 */
  ratio: number | null
  /**
   * conservative：规则窗明显短于 t20，偏保守（宁可少报）
   * comparable：两者量级相当
   * tight：规则窗长于 t20，可能在药物已基本清除后仍报警
   */
  verdict: WindowVerdict
}

/** 审计规则时间窗与药物动力学是否匹配 */
export function auditWindow(profile: PkProfile, windowHours: number, fraction = 0.2): WindowAudit {
  const t20 = timeToFraction(profile, fraction)
  if (t20 === null || !Number.isFinite(t20) || t20 <= 0) {
    return { windowHours, t20Hours: null, ratio: null, verdict: 'comparable' }
  }
  const ratio = windowHours / t20
  const verdict: WindowVerdict = ratio < 0.6 ? 'conservative' : ratio > 1.4 ? 'tight' : 'comparable'
  return { windowHours, t20Hours: t20, ratio, verdict }
}

/** 从药物条目取参数；缺 t½ 或 Tmax 时返回 null，调用方回退到纯时间窗 */
export function profileOf(drug: Drug): PkProfile | null {
  if (!drug.halfLifeHours || !drug.tmaxHours) return null
  if (drug.halfLifeHours <= 0 || drug.tmaxHours <= 0) return null
  return { halfLifeHours: drug.halfLifeHours, tmaxHours: drug.tmaxHours }
}
