import type { Meal } from '../lib/types'
import type { NutrientWatch } from '../lib/evaluate'
import { mealNutrientTotal } from '../lib/evaluate'
import { formatNumber, nutrientDecimals, percentOf } from '../lib/format'

/**
 * 营养微条：4px 高，填充按「占阈值百分比」。
 * 超过 100% 才换成等级色——颜色只表达等级，不做装饰。
 */
export function NutrientBars({
  meal,
  watches,
  emphasis,
}: {
  meal: Meal
  watches: NutrientWatch[]
  emphasis?: boolean
}) {
  if (watches.length === 0 || meal.items.length === 0) return null

  const rows = watches
    .map((w) => {
      const total = mealNutrientTotal(meal, w.nutrient)
      return { w, total }
    })
    .filter((r) => r.total.value > 0)

  if (rows.length === 0) return null

  return (
    <div className={`nbars${emphasis ? ' is-emphasis' : ''}`}>
      {rows.map(({ w, total }) => {
        const pct = percentOf(total.value, w.threshold)
        const over = pct >= 100
        return (
          <div className="nbar" key={w.nutrient}>
            <span className="nbar__label">{w.label}</span>
            <span className="nbar__track">
              <span
                className={`nbar__fill${over ? ' nbar__fill--over' : ''}`}
                style={{ width: `${Math.min(100, pct)}%` }}
              />
            </span>
            <span className="nbar__val">
              {formatNumber(total.value, nutrientDecimals(total.value, w.nutrient))}
              <span className="nbar__unit">
                {' '}
                / {formatNumber(w.threshold, 0)} {w.unit}
              </span>
              {total.partial ? <span className="nbar__partial" title="部分食材未收录该营养素">*</span> : null}
            </span>
          </div>
        )
      })}
    </div>
  )
}
