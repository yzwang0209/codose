/**
 * 本地状态：zustand + persist(localStorage)。
 * 没有后端、没有账号，所有数据只存在这台机器的浏览器里。
 */
import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { format } from 'date-fns'
import type { ClockTime, ISODate, Meal, MealSlot, OnboardingState, Regimen } from './types'
import { MEAL_SLOTS } from './types'
import { migratePersisted } from './onboarding'
import { PRODUCT_BY_ID } from '../data/products'

export const todayISO = (): ISODate => format(new Date(), 'yyyy-MM-dd')

const uid = (): string =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `id-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`

interface CodoseState {
  activeDate: ISODate
  regimens: Regimen[]
  days: Record<ISODate, Meal[]>
  /** 是否载入过示例数据（界面会显示「示例」角标，避免误认成真实记录） */
  isDemo: boolean
  savedAt: string | null
  /** 首次启动引导的状态（是否看过、以什么方式结束） */
  onboarding: OnboardingState

  setActiveDate: (date: ISODate) => void
  addRegimen: (drugId: string, doseMg: number, times: ClockTime[], viaProductId?: string) => void
  updateRegimen: (id: string, patch: Partial<Pick<Regimen, 'doseMg' | 'times' | 'note'>>) => void
  removeRegimen: (id: string) => void
  /**
   * 按商品药一次展开成多条用药（一个成分一条）。
   * 返回实际写入的成分数量；未收录成分会被跳过，由调用方提示。
   */
  addProductRegimens: (productId: string, time: ClockTime) => number
  /** 移除由某个商品药带入的全部用药 */
  removeProductRegimens: (productId: string) => void
  addMeal: (slot: MealSlot) => string | null
  removeMeal: (mealId: string) => void
  setMealTime: (mealId: string, time: ClockTime) => void
  addFood: (mealId: string, foodId: string, grams: number) => void
  setFoodGrams: (mealId: string, uid: string, grams: number) => void
  removeFood: (mealId: string, uid: string) => void
  loadExample: (scenario?: DemoScenario) => void
  /** 结束引导：记录时间与结束方式，之后不再自动弹出 */
  finishOnboarding: (outcome: 'done' | 'skipped') => void
  /** 把 seenAt 置空，让引导可以重新触发（不清 outcome，保留「看过」的事实） */
  replayOnboarding: () => void
  /** 导出为 JSON 文本（不含 activeDate 与 savedAt 之外的运行时状态） */
  exportSnapshot: () => string
  /** 导入 JSON 文本；返回错误信息而不是抛异常，交给界面提示 */
  importSnapshot: (text: string) => { ok: boolean; error?: string }
  reset: () => void
}

/** 示例场景：不再只有一个「华法林」，用户可以从三种典型用药里挑一个看 */
export type DemoScenario = 'anticoag' | 'bp' | 'cold'

const DEMO_REGIMENS: Record<
  DemoScenario,
  { drugId: string; doseMg: number; times: ClockTime[]; note?: string; viaProductId?: string }[]
> = {
  anticoag: [
    { drugId: 'warfarin', doseMg: 3, times: ['08:00'], note: '晚餐后不要额外加绿叶菜' },
    { drugId: 'simvastatin', doseMg: 20, times: ['21:00'] },
  ],
  bp: [
    { drugId: 'amlodipine', doseMg: 5, times: ['07:00'] },
    { drugId: 'atorvastatin', doseMg: 20, times: ['21:00'] },
    { drugId: 'aspirin', doseMg: 100, times: ['08:00'], note: '抗血小板剂量，不是止痛剂量' },
  ],
  cold: [
    {
      drugId: 'paracetamol',
      doseMg: 200,
      times: ['08:00', '18:00'],
      note: '按一袋感冒灵的规格',
      viaProductId: 'ganmaoling',
    },
    { drugId: 'ibuprofen', doseMg: 300, times: ['20:00'], viaProductId: 'fenbid' },
  ],
}

const MEAL_TIME: Record<MealSlot, ClockTime> = {
  breakfast: '07:30',
  lunch: '12:30',
  dinner: '18:30',
  snack: '15:30',
}

/** 三种场景共用一套「早/午/晚」骨架，只换关键食材 */
function demoMeals(scenario: DemoScenario, spinach: number, isToday: boolean): Meal[] {
  const mk = (slot: MealSlot, items: { foodId: string; grams: number }[]): Meal => ({
    id: uid(),
    slot,
    time: MEAL_TIME[slot],
    items: items.map((i) => ({ uid: uid(), ...i })),
  })

  if (scenario === 'cold') {
    const dinner = [
      { foodId: 'rice', grams: 150 },
      { foodId: 'spinach', grams: 100 },
      { foodId: 'tofu-firm', grams: 100 },
    ]
    if (isToday) dinner.push({ foodId: 'wine', grams: 150 })
    return [
      mk('breakfast', [
        { foodId: 'congee', grams: 250 },
        { foodId: 'egg', grams: 50 },
        { foodId: 'furu', grams: 10 },
      ]),
      mk('lunch', [
        { foodId: 'noodles', grams: 200 },
        { foodId: 'tomato', grams: 150 },
        { foodId: 'pork', grams: 60 },
      ]),
      mk('dinner', dinner),
    ]
  }

  if (scenario === 'bp') {
    const dinner = [
      { foodId: 'rice', grams: 150 },
      { foodId: 'chicken-breast', grams: 120 },
      { foodId: 'shiitake', grams: 60 },
      { foodId: 'spinach', grams: 100 },
    ]
    if (isToday) dinner.push({ foodId: 'grapefruit', grams: 150 })
    return [
      mk('breakfast', [
        { foodId: 'mantou', grams: 100 },
        { foodId: 'egg', grams: 50 },
        { foodId: 'soymilk', grams: 250 },
      ]),
      mk('lunch', [
        { foodId: 'rice', grams: 150 },
        { foodId: 'grass-carp', grams: 100 },
        { foodId: 'waterspinach', grams: 150 },
        { foodId: 'banana', grams: 100 },
      ]),
      mk('dinner', dinner),
    ]
  }

  const dinner = [
    { foodId: 'tofu-firm', grams: 150 },
    ...(spinach > 0 ? [{ foodId: 'spinach', grams: spinach }] : []),
  ]
  if (isToday) dinner.push({ foodId: 'grapefruit', grams: 150 })
  return [
    mk('breakfast', [
      { foodId: 'egg', grams: 50 },
      { foodId: 'milk', grams: 240 },
      { foodId: 'corn', grams: 100 },
    ]),
    mk('lunch', [
      { foodId: 'tomato', grams: 150 },
      { foodId: 'beef', grams: 80 },
      { foodId: 'potato', grams: 150 },
      { foodId: 'broccoli', grams: 100 },
    ]),
    mk('dinner', dinner),
  ]
}

const emptyDays = (): Record<ISODate, Meal[]> => ({})

function mealsFor(days: Record<ISODate, Meal[]>, date: ISODate): Meal[] {
  return days[date] ?? []
}

/** 构造一条餐次记录 */
function makeMeal(slot: MealSlot): Meal {
  const preset = MEAL_SLOTS.find((s) => s.id === slot) ?? MEAL_SLOTS[0]
  return { id: uid(), slot, time: preset.defaultTime, items: [] }
}

/**
 * 存储适配：浏览器用 localStorage；Node（单测）或隐私模式不可用时退回内存实现。
 * persist 只要求 getItem/setItem/removeItem 三个方法。
 */
function safeStorage() {
  try {
    if (typeof localStorage !== 'undefined') return localStorage
  } catch {
    // 隐私模式下访问 localStorage 可能直接抛错
  }
  const memory = new Map<string, string>()
  return {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value)
    },
    removeItem: (key: string) => {
      memory.delete(key)
    },
  }
}
export const useStore = create<CodoseState>()(
  persist(
    (set, get) => ({
      activeDate: todayISO(),
      regimens: [],
      days: emptyDays(),
      isDemo: false,
      savedAt: null,
      onboarding: { seenAt: null, outcome: null },

      setActiveDate: (date) => set({ activeDate: date }),

      addRegimen: (drugId, doseMg, times, viaProductId) =>
        set((state) => {
          const existing = state.regimens.find((r) => r.drugId === drugId)
          const regimens = existing
            ? state.regimens.map((r) =>
                r.id === existing.id
                  ? {
                      ...r,
                      doseMg,
                      times: [...[...new Set([...times, ...r.times])]].sort(),
                      viaProductId: r.viaProductId ?? viaProductId,
                    }
                  : r,
              )
            : [
                ...state.regimens,
                { id: uid(), drugId, doseMg, times: [...times].sort(), viaProductId },
              ]
          return { regimens, isDemo: false, savedAt: new Date().toISOString() }
        }),

      addProductRegimens: (productId, time) => {
        const product = PRODUCT_BY_ID[productId]
        if (!product) return 0
        const specs = product.ingredients.flatMap((i) =>
          i.kind === 'drug' ? [{ drugId: i.drugId, doseMg: i.doseMg }] : [],
        )
        if (specs.length === 0) return 0
        set((state) => {
          const regimens = [...state.regimens]
          for (const spec of specs) {
            const idx = regimens.findIndex((r) => r.drugId === spec.drugId)
            if (idx >= 0) {
              const current = regimens[idx]
              regimens[idx] = {
                ...current,
                // 已有记录时保留用户填过的剂量，只把新时间并进去
                doseMg: current.viaProductId === productId && spec.doseMg ? spec.doseMg : current.doseMg,
                times: [...new Set([...current.times, time])].sort(),
                viaProductId: current.viaProductId ?? productId,
              }
            } else {
              regimens.push({
                id: uid(),
                drugId: spec.drugId,
                doseMg: spec.doseMg ?? 1,
                times: [time],
                viaProductId: productId,
              })
            }
          }
          return { regimens, isDemo: false, savedAt: new Date().toISOString() }
        })
        return specs.length
      },

      removeProductRegimens: (productId) =>
        set((state) => ({
          regimens: state.regimens.filter((r) => r.viaProductId !== productId),
          isDemo: false,
          savedAt: new Date().toISOString(),
        })),

      updateRegimen: (id, patch) =>
        set((state) => ({
          regimens: state.regimens.map((r) =>
            r.id === id
              ? {
                  ...r,
                  ...patch,
                  times: patch.times ? [...patch.times].sort() : r.times,
                }
              : r,
          ),
          isDemo: false,
          savedAt: new Date().toISOString(),
        })),

      removeRegimen: (id) =>
        set((state) => ({
          regimens: state.regimens.filter((r) => r.id !== id),
          isDemo: false,
          savedAt: new Date().toISOString(),
        })),

      addMeal: (slot): string | null => {
        const { activeDate: date, days } = get()
        const existing = mealsFor(days, date).find((m) => m.slot === slot)
        if (existing) return existing.id
        const meal = makeMeal(slot)
        set((state) => ({
          days: { ...state.days, [date]: [...mealsFor(state.days, date), meal] },
          savedAt: new Date().toISOString(),
        }))
        return meal.id
      },

      removeMeal: (mealId) =>
        set((state) => {
          const date = state.activeDate
          const next = mealsFor(state.days, date).filter((m) => m.id !== mealId)
          return {
            days: { ...state.days, [date]: next },
            savedAt: new Date().toISOString(),
          }
        }),

      setMealTime: (mealId, time) =>
        set((state) => {
          const date = state.activeDate
          return {
            days: {
              ...state.days,
              [date]: mealsFor(state.days, date).map((m) =>
                m.id === mealId ? { ...m, time } : m,
              ),
            },
            savedAt: new Date().toISOString(),
          }
        }),

      addFood: (mealId, foodId, grams) =>
        set((state) => {
          const date = state.activeDate
          return {
            days: {
              ...state.days,
              [date]: mealsFor(state.days, date).map((m) => {
                if (m.id !== mealId) return m
                const same = m.items.find((i) => i.foodId === foodId)
                if (same) {
                  return {
                    ...m,
                    items: m.items.map((i) =>
                      i.uid === same.uid ? { ...i, grams: Math.round(i.grams + grams) } : i,
                    ),
                  }
                }
                return { ...m, items: [...m.items, { uid: uid(), foodId, grams }] }
              }),
            },
            savedAt: new Date().toISOString(),
          }
        }),

      setFoodGrams: (mealId, entryUid, grams) =>
        set((state) => {
          const date = state.activeDate
          const safe = Math.max(1, Math.min(2000, Math.round(grams)))
          return {
            days: {
              ...state.days,
              [date]: mealsFor(state.days, date).map((m) =>
                m.id === mealId
                  ? {
                      ...m,
                      items: m.items.map((i) =>
                        i.uid === entryUid ? { ...i, grams: safe } : i,
                      ),
                    }
                  : m,
              ),
            },
            savedAt: new Date().toISOString(),
          }
        }),

      removeFood: (mealId, entryUid) =>
        set((state) => {
          const date = state.activeDate
          return {
            days: {
              ...state.days,
              [date]: mealsFor(state.days, date).map((m) =>
                m.id === mealId
                  ? { ...m, items: m.items.filter((i) => i.uid !== entryUid) }
                  : m,
              ),
            },
            savedAt: new Date().toISOString(),
          }
        }),

      loadExample: (scenario = 'anticoag') => {
        const today = todayISO()
        const days: Record<ISODate, Meal[]> = {}
        const base = new Date(`${today}T00:00:00`)

        // 近 7 天：维生素 K 有高有低，用来演示「稳定性」而不是「绝对值」
        const spinachByOffset: Record<number, number> = {
          6: 60,
          5: 0,
          4: 120,
          3: 40,
          2: 150,
          1: 80,
          0: 100,
        }

        for (let offset = 6; offset >= 0; offset--) {
          const d = new Date(base)
          d.setDate(d.getDate() - offset)
          const key = format(d, 'yyyy-MM-dd')
          days[key] = demoMeals(scenario, spinachByOffset[offset] ?? 0, offset === 0)
        }

        set({
          activeDate: today,
          isDemo: true,
          days,
          regimens: DEMO_REGIMENS[scenario].map((r) => ({ id: uid(), ...r })),
          savedAt: new Date().toISOString(),
        })
      },

      finishOnboarding: (outcome) =>
        set({
          onboarding: { seenAt: new Date().toISOString(), outcome },
          savedAt: new Date().toISOString(),
        }),

      replayOnboarding: () =>
        set((state) => ({ onboarding: { ...state.onboarding, seenAt: null } })),

      exportSnapshot: () => {
        const state = get()
        return JSON.stringify(
          {
            format: 'codose-backup',
            version: 2,
            exportedAt: new Date().toISOString(),
            regimens: state.regimens,
            days: state.days,
            onboarding: state.onboarding,
          },
          null,
          2,
        )
      },

      importSnapshot: (text) => {
        let parsed: unknown
        try {
          parsed = JSON.parse(text)
        } catch {
          return { ok: false, error: '不是合法的 JSON 文件' }
        }
        const data = parsed as Partial<{
          format: string
          regimens: Regimen[]
          days: Record<ISODate, Meal[]>
          onboarding: { seenAt: string | null; outcome: 'done' | 'skipped' | null }
        }>
        if (!data || typeof data !== 'object' || !Array.isArray(data.regimens) || !data.days) {
          return { ok: false, error: '缺少 regimens 或 days 字段' }
        }
        const regimensOk = data.regimens.every(
          (r) => r && typeof r === 'object' && typeof r.drugId === 'string' && Array.isArray(r.times),
        )
        if (!regimensOk) return { ok: false, error: 'regimens 结构不完整' }
        set({
          regimens: data.regimens,
          days: data.days,
          isDemo: false,
          onboarding: data.onboarding ?? { seenAt: null, outcome: null },
          savedAt: new Date().toISOString(),
        })
        return { ok: true }
      },
      reset: () =>
        set({
          activeDate: todayISO(),
          regimens: [],
          days: emptyDays(),
          isDemo: false,
          savedAt: new Date().toISOString(),
          // 「清空本机数据」等于回到初始状态，引导也一并重置
          onboarding: { seenAt: null, outcome: null },
        }),
    }),
    {
      name: 'codose.v1',
      version: 2,
      storage: createJSONStorage(safeStorage),
      // v1 → v2：新增 onboarding 字段。老用户视为已看过，不再打扰。
      // 返回的是 partialize 允许的子集，运行时由 persist 与初始 state 合并补全。
      migrate: (persisted, version) =>
        migratePersisted(persisted, version) as unknown as CodoseState,
      // activeDate 与 savedAt 不入库：每次打开都应该是「今天」
      partialize: (state) => ({
        regimens: state.regimens,
        days: state.days,
        isDemo: state.isDemo,
        onboarding: state.onboarding,
      }),
    },
  ),
)

/** 读取当前日期下的餐次（按时间排序） */
export function useMeals(): Meal[] {
  const days = useStore((s) => s.days)
  const date = useStore((s) => s.activeDate)
  return [...mealsFor(days, date)].sort((a, b) => a.time.localeCompare(b.time))
}
