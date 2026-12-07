/**
 * 同服 CoDose · 类型契约
 *
 * 这个文件是全站唯一的字段定义来源：数据文件、规则引擎、界面都从这里
 * 取类型。改动任何字段，先改这里，再改 docs/data-model.md。
 */

/** 风险等级：1 记录 / 2 注意 / 3 避免 */
export type Severity = 1 | 2 | 3

/** 证据分级：说明书 / 临床文献 / 专家共识 */
export type Evidence = 'label' | 'literature' | 'consensus'

/** 食物分组：12 组。海苔紫菜（藻类）、谷薯、菌菇各自成组，理由见 docs/data-model.md */
export type FoodGroup =
  | '叶菜'
  | '谷薯'
  | '根茎'
  | '豆制品'
  | '菌菇'
  | '发酵'
  | '乳制品'
  | '肉蛋'
  | '海藻'
  | '水果'
  | '饮品'
  | '调味'

/** 可参与阈值计算的营养素字段（boolean 的 furanocoumarin 不参与） */
export type NutrientKey =
  | 'vitaminK_ug'
  | 'potassium_mg'
  | 'calcium_mg'
  | 'iron_mg'
  | 'tyramine_mg'
  | 'caffeine_mg'
  | 'alcohol_g'

export interface FoodNutrients {
  vitaminK_ug: number | null
  potassium_mg: number | null
  calcium_mg: number | null
  iron_mg: number | null
  tyramine_mg: number | null
  caffeine_mg: number | null
  alcohol_g: number | null
  /** 呋喃香豆素（西柚/柚子类）：只做布尔标记，不参与剂量计算 */
  furanocoumarin: boolean
}

export interface Food {
  id: string
  name: string
  alias?: string[]
  group: FoodGroup
  per100g: FoodNutrients
  /** 常见份量，用于选择器与「一碗/一杯」换算 */
  portion: { label: string; grams: number }[]
  /** 数据来源（具体条目号或文献） */
  source: string
}

export interface Drug {
  id: string
  name: string
  brand?: string
  /**
   * 通用名之外的识别入口：常见商品名、俗称、简写。
   * 参与搜索，让「芬必得」「络活喜」这类用户唯一记得的名字能被命中。
   * 复方制剂不放这里，走 Product 层——一个商品对应多个成分时，
   * 塞进 aliases 会丢失「同时含几种成分」的事实。
   */
  aliases?: string[]
  class: string
  halfLifeHours?: number
  /**
   * 口服给药后达到峰浓度的时间（小时），来自说明书。
   * 与 halfLifeHours 一起用于一室模型：C(t)/Cmax 与「浓度降至 20% 的时点」，
   * 用来审计规则的时间窗是否偏宽或偏窄（lib/pk.ts）。
   */
  tmaxHours?: number
  notes: string
  /** 关联的饮食关注点，仅用于详情页展示与搜索 */
  dietFlags: string[]
  sources: Source[]
}

/* ------------------------------------------------------------------ */
/* 商品药（识别层）                                                    */
/* ------------------------------------------------------------------ */

/** 制剂自身的属性，不来自任何单一成分 */
export type ProductFlag = '含酒精' | '含钾盐' | '含咖啡因' | '含钠'

export type ProductIngredient =
  /** 已收录的药理实体 */
  | { kind: 'drug'; drugId: string; doseMg?: number }
  /** 未收录的辅料/成分：如实标注，不假装不存在 */
  | { kind: 'other'; name: string; note?: string }

/**
 * 商品药 = 市场实体（药盒上印的那个名字）。
 * 与 Drug（药理实体）正交：Drug 负责「这个成分有什么规则」，
 * Product 负责「用户手里的这盒药由哪些成分组成」。
 */
export interface Product {
  id: string
  name: string
  aliases?: string[]
  form: '片剂' | '胶囊' | '颗粒剂' | '口服液' | '糖浆' | '丸剂' | '散剂'
  ingredients: ProductIngredient[]
  flags?: ProductFlag[]
  /** 该制剂的特别说明，例如「含酒精，与头孢类同服可致双硫仑样反应」 */
  note?: string
  source: string
}

export interface Source {
  /** label = 说明书；literature = 临床文献；consensus = 专家共识/综述 */
  kind: Evidence
  title: string
  detail: string
}

export type RuleTarget =
  | { kind: 'nutrient'; nutrient: NutrientKey; threshold: number; unit: string }
  | { kind: 'food'; foodIds: string[] }
  | { kind: 'group'; group: FoodGroup }

/**
 * 相互作用的驱动因素：血药浓度 / 药理效应 / 抑制剂效应。
 * 用于 PK 审计分组——不同机制不能用同一条浓度曲线判断窗口是否合理。
 */
export type Driving = 'concentration' | 'effect' | 'inhibitor'

export interface Rule {
  id: string
  drugId: string
  /** 该规则由什么驱动，决定 PK 审计是否适用 */
  driving: Driving
  target: RuleTarget
  /** 与服药时间的关联窗口（小时） */
  windowHours: number
  severity: Severity
  mechanism: string
  advice: string
  evidence: Evidence
  source: string
  /** 该规则在界面上的短标题，例如「酪胺负荷」 */
  topic: string
}

/* ------------------------------------------------------------------ */
/* 用户数据（本地存储）                                                */
/* ------------------------------------------------------------------ */

export type ISODate = string // YYYY-MM-DD
export type ClockTime = string // HH:mm
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'

export const MEAL_SLOTS: { id: MealSlot; label: string; defaultTime: ClockTime }[] = [
  { id: 'breakfast', label: '早餐', defaultTime: '07:30' },
  { id: 'lunch', label: '午餐', defaultTime: '12:30' },
  { id: 'dinner', label: '晚餐', defaultTime: '18:30' },
  { id: 'snack', label: '加餐', defaultTime: '15:30' },
]

export interface FoodEntry {
  /** 稳定 id，用于删除与动画 key */
  uid: string
  foodId: string
  grams: number
}

export interface Meal {
  id: string
  slot: MealSlot
  time: ClockTime
  items: FoodEntry[]
}

/** 用药方案：每天固定时间服用 */
export interface Regimen {
  id: string
  drugId: string
  doseMg: number
  times: ClockTime[]
  note?: string
  /** 这条用药是由哪个商品药展开而来的（用于「来自感冒灵颗粒」的溯源） */
  viaProductId?: string
}

export interface DayPlan {
  date: ISODate
  meals: Meal[]
}

/**
 * 首次启动引导的状态。
 *
 * 只记录「结束方式」与「结束时刻」，不记录进行到第几步：
 * 中途刷新的概率很低，而从第 3 步继续对已经忘了上下文的用户更困惑，
 * 重来一遍也只有几十秒。
 */
export interface OnboardingState {
  /** 完成或跳过的时刻；null = 从未看过 */
  seenAt: string | null
  outcome: 'done' | 'skipped' | null
}

/* ------------------------------------------------------------------ */
/* 评估结果                                                            */
/* ------------------------------------------------------------------ */

/** avoid 避免 / caution 注意 / record 记录 */
export type Level = 'avoid' | 'caution' | 'record'

export interface Finding {
  id: string
  ruleId: string
  /** 维 K 稳定性提示等非规则来源的标记 */
  origin: 'rule' | 'stability'
  drugId: string
  drugName: string
  topic: string
  /** 命中的食物（可能多个） */
  foodIds: string[]
  foodNames: string[]
  mealId: string
  mealSlot: MealSlot
  mealTime: ClockTime
  /** 触发本次计算的服药时间 */
  doseTime: ClockTime
  /** 餐次与服药的时间差（分钟，带符号：负数=餐在药前） */
  deltaMinutes: number
  /** 实际摄入量（营养素单位或克） */
  intake: number
  /** 阈值；食物类规则为 100g 参考份 */
  threshold: number
  unit: string
  /** 剂量暴露度 E，0–1.5 */
  exposure: number
  /** 时序暴露度 T，0–1 */
  timeFactor: number
  score: number
  severity: Severity
  level: Level
  mechanism: string
  advice: string
  evidence: Evidence
  source: string
  /** 参与计算的食材中存在「未收录」的营养素值，摄入量只是下限 */
  partialData?: boolean
}

export interface NutrientStats {
  /** 最近 7 天每日摄入，按日期升序，最后一项为今天 */
  series: { date: ISODate; value: number }[]
  mean: number
  sd: number
  cv: number
  /** 今天 / 基线中位数（baseline 为 0 时返回 null） */
  spike: number | null
  /** 非零记录的中位数，作为「基线」 */
  baseline: number
  /** 有非零记录的天数 */
  sampleDays: number
  /** 是否达到可信评估门槛（≥3 天非零记录） */
  evaluable: boolean
}

/** 维生素 K 的统计口径与通用结构一致，保留别名以兼容既有引用 */
export type VitaminKStats = NutrientStats

export interface DayRisk {
  /** 0–100 */
  score: number
  band: 'low' | 'watch' | 'adjust'
  label: string
  maxScore: number
  count: number
}
