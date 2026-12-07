/**
 * 华法林药物基因组学剂量模型（IWPC 2009）。
 *
 * 来源：International Warfarin Pharmacogenetics Consortium. Estimation of the
 * warfarin dose that is required for stable anticoagulation based on clinical
 * variables and the CYP2C9 and VKORC1 genotypes. N Engl J Med. 2009;360:753-64.
 *
 * 公式（对「周剂量」开方后线性建模）：
 *   √(mg/周) = 5.6044
 *            − 0.2614 × (年龄/10)
 *            + 0.0087 × 身高(cm)
 *            + 0.0128 × 体重(kg)
 *            − VKORC1 系数（G/G 0；A/G 0.8677；A/A 1.6974；未知 0.4854）
 *            − CYP2C9 系数（*1/*1 0；*1/*2 0.5211；*1/*3 0.9357；
 *                          *2/*2 1.0616；*2/*3 1.9206；*3/*3 2.3312；未知 0.2188）
 *            − 种族系数（白人 0；亚洲 0.1092；黑人 0.2760；混合/缺失 0.1032）
 *            + 1.1816（合用酶诱导剂）
 *            − 0.5503（合用胺碘酮）
 *
 * 边界：这是**群体模型**，解释约 47% 的剂量变异；不适用于负荷剂量、
 * 不适用于严重肝病/心力衰竭/妊娠，也不能替代 INR 监测。
 * 本模块只做「与用户当前方案是否明显不符」的提示，不构成处方建议。
 */

export type Vkorc1Genotype = 'GG' | 'GA' | 'AA' | 'unknown'
export type Cyp2c9Genotype =
  | '*1/*1'
  | '*1/*2'
  | '*1/*3'
  | '*2/*2'
  | '*2/*3'
  | '*3/*3'
  | 'unknown'
export type WarfarinRace = 'white' | 'asian' | 'black' | 'mixed' | 'unknown'

export interface WarfarinInput {
  ageYears: number
  heightCm: number
  weightKg: number
  vkorc1: Vkorc1Genotype
  cyp2c9: Cyp2c9Genotype
  race: WarfarinRace
  /** 是否合用酶诱导剂（利福平、卡马西平、苯妥英等） */
  enzymeInducer: boolean
  /** 是否合用胺碘酮 */
  amiodarone: boolean
}

export interface WarfarinDose {
  /** 预测的稳定期周剂量（mg/周） */
  weeklyMg: number
  /** 折算日剂量（mg/日） */
  dailyMg: number
  /** 公式左侧的平方根值，便于论文复算 */
  root: number
  /** 是否落在说明书常见维持剂量区间（2–10 mg/日）之外 */
  outsideTypicalRange: boolean
}

const VKORC1_COEF: Record<Vkorc1Genotype, number> = {
  GG: 0,
  GA: 0.8677,
  AA: 1.6974,
  unknown: 0.4854,
}

const CYP2C9_COEF: Record<Cyp2c9Genotype, number> = {
  '*1/*1': 0,
  '*1/*2': 0.5211,
  '*1/*3': 0.9357,
  '*2/*2': 1.0616,
  '*2/*3': 1.9206,
  '*3/*3': 2.3312,
  unknown: 0.2188,
}

const RACE_COEF: Record<WarfarinRace, number> = {
  white: 0,
  asian: 0.1092,
  black: 0.276,
  mixed: 0.1032,
  // IWPC 原文将「Mixed/Missing」合并处理，未知种族沿用该系数
  unknown: 0.1032,
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0
}

/**
 * 计算 IWPC 预测剂量。输入不合法（年龄/身高/体重非正数）时返回 null，
 * 由调用方显示「请填写完整」。
 */
export function iwpcDose(input: WarfarinInput): WarfarinDose | null {
  if (!isPositive(input.ageYears) || !isPositive(input.heightCm) || !isPositive(input.weightKg)) {
    return null
  }
  if (input.ageYears > 120 || input.heightCm > 250 || input.weightKg > 300) return null

  const root =
    5.6044 -
    0.2614 * (input.ageYears / 10) +
    0.0087 * input.heightCm +
    0.0128 * input.weightKg -
    VKORC1_COEF[input.vkorc1] -
    CYP2C9_COEF[input.cyp2c9] -
    RACE_COEF[input.race] +
    (input.enzymeInducer ? 1.1816 : 0) -
    (input.amiodarone ? 0.5503 : 0)

  if (root <= 0) return null
  const weeklyMg = root * root
  const dailyMg = weeklyMg / 7
  return {
    weeklyMg,
    dailyMg,
    root,
    outsideTypicalRange: dailyMg < 2 || dailyMg > 10,
  }
}

/** 与用户当前剂量比对：返回差异百分比（正数=当前剂量高于预测） */
export function compareWithCurrent(dose: WarfarinDose, currentDailyMg: number): number | null {
  if (!isPositive(currentDailyMg)) return null
  return ((currentDailyMg - dose.dailyMg) / dose.dailyMg) * 100
}

/**
 * 方案里的「日总量」：单次剂量 × 每日次数。
 * Regimen.doseMg 是单次剂量（界面写作「单次剂量 (mg)」），
 * 直接拿它当日剂量比较，遇到每日两次会把差异算成两倍。
 * 只支持等剂量多次；早晚剂量不同时，本函数给出的仍是近似值。
 */
export function dailyDoseOf(regimen: { doseMg: number; times: readonly string[] }): number {
  const times = Math.max(1, regimen.times.length)
  return regimen.doseMg * times
}
