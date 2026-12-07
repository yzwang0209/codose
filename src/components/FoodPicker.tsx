import { useEffect, useMemo, useRef, useState } from 'react'
import { Check, Plus, Search, X } from 'lucide-react'
import { COMMON_FOOD_IDS, FOODS, FOOD_GROUPS } from '../data/foods'
import type { Food, FoodGroup, Meal, NutrientKey } from '../lib/types'
import { MEAL_LABEL, NUTRIENT_META, formatNutrientValue } from '../lib/format'
import { activeNutrientWatches } from '../lib/evaluate'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { GroupIcon } from './art'

/** 稳定引用，避免选择器每次返回新数组导致 React 无限重渲染 */
const EMPTY_MEALS: Meal[] = []

const SHORT: Partial<Record<NutrientKey, string>> = {
  vitaminK_ug: '维K',
  potassium_mg: '钾',
  calcium_mg: '钙',
  iron_mg: '铁',
  tyramine_mg: '酪胺',
  caffeine_mg: '咖啡因',
  alcohol_g: '酒精',
}

export function FoodPicker() {
  const { open, mealId, focusFoodId } = useUI((s) => s.picker)
  const close = useUI((s) => s.closePicker)
  const toast = useUI((s) => s.toast)

  const days = useStore((s) => s.days)
  const activeDate = useStore((s) => s.activeDate)
  const meals = days[activeDate] ?? EMPTY_MEALS
  const regimens = useStore((s) => s.regimens)
  const addFood = useStore((s) => s.addFood)

  const [query, setQuery] = useState('')
  const [tab, setTab] = useState<'common' | FoodGroup>('common')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [justAdded, setJustAdded] = useState<string | null>(null)
  const [custom, setCustom] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  const meal = meals.find((m) => m.id === mealId) ?? null

  useEffect(() => {
    if (!open) return
    setQuery('')
    setExpanded(focusFoodId ?? null)
    // 预选的食物如果不在「常用」里（例如从建议按钮直接加西柚），
    // 就落在它所属的分组，否则用户会看到一个空的展开区。
    const focus = focusFoodId ? FOODS.find((f) => f.id === focusFoodId) : null
    setTab(focus && !COMMON_FOOD_IDS.includes(focus.id) ? focus.group : 'common')
    const t = window.setTimeout(() => inputRef.current?.focus(), 60)
    return () => window.clearTimeout(t)
  }, [open, focusFoodId])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, close])

  const watches = useMemo(() => activeNutrientWatches(regimens), [regimens])
  /**
   * 每行只显示两个指标：与当前用药最相关的一个 + 钾（作参照）。
   * 酒精不进提示位——它只在啤酒/红酒里有值，放在菠菜那一行只会显示「未收录」。
   */
  const nutrientKeys: NutrientKey[] = useMemo(() => {
    const keys = watches.map((w) => w.nutrient)
    const PRIORITY: NutrientKey[] = [
      'tyramine_mg',
      'vitaminK_ug',
      'calcium_mg',
      'iron_mg',
      'caffeine_mg',
      'potassium_mg',
    ]
    const first = PRIORITY.find((k) => keys.includes(k)) ?? 'vitaminK_ug'
    const second: NutrientKey = first === 'potassium_mg' ? 'vitaminK_ug' : 'potassium_mg'
    return [first, second]
  }, [watches])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = FOODS
    if (q) {
      list = FOODS.filter(
        (f) =>
          f.name.toLowerCase().includes(q) ||
          (f.alias ?? []).some((a) => a.toLowerCase().includes(q)) ||
          f.group.includes(q),
      )
    } else if (tab === 'common') {
      list = COMMON_FOOD_IDS.map((id) => FOODS.find((f) => f.id === id)).filter(
        (f): f is Food => Boolean(f),
      )
    } else {
      list = FOODS.filter((f) => f.group === tab)
    }
    return list
  }, [query, tab])

  if (!open || !meal) return null

  const handleAdd = (food: Food, grams: number) => {
    addFood(meal.id, food.id, grams)
    setJustAdded(food.id)
    setExpanded(null)
    setCustom('')
    toast(`已加入${MEAL_LABEL[meal.slot]} · ${food.name} ${grams}g`)
    window.setTimeout(() => setJustAdded(null), 1200)
  }

  return (
    <>
      <div className="scrim" onClick={close} aria-hidden />
      <div className="sheet" role="dialog" aria-modal="true" aria-label="选择食物">
        <div className="sheet__head">
          <div className="sheet__headmain">
            <div className="sec-label">
              <span className="sec-label__no">＋</span> 加入{MEAL_LABEL[meal.slot]}
            </div>
            <h2 className="sheet__title">挑两样今天要吃的</h2>
          </div>
          <button className="icon-btn sheet__close" onClick={close} aria-label="关闭选择器">
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>

        <div className="searchbox">
          <Search size={16} strokeWidth={1.8} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索菠菜、豆腐、西柚…（也可输入分组）"
            aria-label="搜索食物"
          />
          {query ? (
            <button className="icon-btn" style={{ width: 28, height: 28 }} onClick={() => setQuery('')} aria-label="清空">
              <X size={14} strokeWidth={2} />
            </button>
          ) : null}
        </div>

        <div className="tabs" role="tablist" aria-label="食物分组">
          <button
            className="tab"
            role="tab"
            aria-pressed={tab === 'common' && !query}
            onClick={() => {
              setTab('common')
              setQuery('')
            }}
          >
            常用
          </button>
          {FOOD_GROUPS.map((g) => (
            <button
              key={g}
              className="tab"
              role="tab"
              aria-pressed={tab === g && !query}
              onClick={() => {
                setTab(g)
                setQuery('')
              }}
            >
              {g}
            </button>
          ))}
        </div>

        <div className="sheet__list">
          {filtered.length === 0 ? (
            <div className="sheet__empty">没有匹配的食物。当前收录 {FOODS.length} 项。</div>
          ) : null}

          {filtered.map((food) => {
            const isOpen = expanded === food.id
            return (
              <div className="foodrow" key={food.id} id={`food-${food.id}`}>
                <div className="foodrow__main">
                  <span className="foodrow__icon">
                    <GroupIcon group={food.group} size={28} />
                  </span>
                  <span className="foodrow__text">
                    <span className="foodrow__name">
                      {food.name}
                      {food.alias?.length ? (
                        <span className="foodrow__alias">{food.alias[0]}</span>
                      ) : null}
                    </span>
                    <span className="foodrow__nutri">
                      {nutrientKeys.map((k) => {
                        const v = food.per100g[k]
                        const meta = NUTRIENT_META[k]
                        return (
                          <span key={k} style={{ marginRight: 14 }}>
                            {SHORT[k] ?? meta.label}{' '}
                            {v === null ? '未收录' : formatNutrientValue(v, k)}
                          </span>
                        )
                      })}
                      {food.per100g.furanocoumarin ? '· 呋喃香豆素' : ''}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="foodrow__add"
                    aria-label={`添加${food.name}`}
                    aria-expanded={isOpen}
                    onClick={() => setExpanded(isOpen ? null : food.id)}
                  >
                    {justAdded === food.id ? (
                      <Check size={16} strokeWidth={2.4} color="var(--primary)" />
                    ) : isOpen ? (
                      <X size={15} strokeWidth={2} />
                    ) : (
                      <Plus size={16} strokeWidth={2} />
                    )}
                  </button>
                </div>

                {isOpen ? (
                  <div className="portions">
                    {food.portion.map((p) => (
                      <button
                        key={p.label}
                        className="portion"
                        onClick={() => handleAdd(food, p.grams)}
                      >
                        {p.label}
                        <span className="g">{p.grams}g</span>
                      </button>
                    ))}
                    <span className="portion portion--custom">
                      <input
                        type="number"
                        min={1}
                        max={2000}
                        placeholder="克数"
                        aria-label={`${food.name}自定义克数`}
                        value={custom}
                        onChange={(e) => setCustom(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            const g = Number(custom)
                            if (g > 0) handleAdd(food, Math.min(2000, Math.round(g)))
                          }
                        }}
                      />
                      <button
                        className="btn btn--primary btn--sm"
                        onClick={() => {
                          const g = Number(custom)
                          if (g > 0) handleAdd(food, Math.min(2000, Math.round(g)))
                        }}
                      >
                        加
                      </button>
                    </span>
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </div>
    </>
  )
}
