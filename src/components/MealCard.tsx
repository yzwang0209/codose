import { useState } from 'react'
import { Plus, Trash2, X } from 'lucide-react'
import type { Finding, Meal } from '../lib/types'
import { FOOD_BY_ID } from '../data/foods'
import { MEAL_LABEL } from '../lib/format'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import type { NutrientWatch } from '../lib/evaluate'
import { LevelGlyph } from './icons'
import { NutrientBars } from './NutrientBars'
import { TimeField } from './TimeField'
import { MealGlyph } from './art'

/** 餐次卡片：空心圆节点这一侧的内容，含食材芯片与份量编辑 */
export function MealCard({
  meal,
  findings,
  linked,
  flagged,
  watches,
}: {
  meal: Meal
  findings: Finding[]
  linked: boolean
  flagged: Set<string>
  watches: NutrientWatch[]
}) {
  const openPicker = useUI((s) => s.openPicker)
  const setMealTime = useStore((s) => s.setMealTime)
  const removeMeal = useStore((s) => s.removeMeal)
  const removeFood = useStore((s) => s.removeFood)
  const setFoodGrams = useStore((s) => s.setFoodGrams)
  const toast = useUI((s) => s.toast)

  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  const worst = findings.reduce<Finding | null>(
    (acc, f) => (!acc || f.severity > acc.severity ? f : acc),
    null,
  )
  const cardClass = [
    'meal',
    linked ? 'is-linked' : '',
    worst ? `is-${worst.level}` : '',
  ]
    .filter(Boolean)
    .join(' ')

  const gramsOf = meal.items.reduce((sum, i) => sum + i.grams, 0)

  return (
    <div className={cardClass}>
      <div className="meal__head">
        <span className="meal__slot">
          <span className="meal__glyph">
            <MealGlyph slot={meal.slot} size={16} />
          </span>
          {MEAL_LABEL[meal.slot]}
        </span>
        <TimeField
          className="meal__time-input"
          value={meal.time}
          label={`${MEAL_LABEL[meal.slot]}时间`}
          onCommit={(t) => setMealTime(meal.id, t)}
        />
        <span className="meal__count">
          {meal.items.length > 0 ? `${meal.items.length} 样 · ${gramsOf} g` : ''}
        </span>
        <div className="meal__tools">
          <button
            type="button"
            className="icon-btn"
            aria-label={`向${MEAL_LABEL[meal.slot]}添加食物`}
            onClick={() => openPicker(meal.id)}
          >
            <Plus size={16} strokeWidth={2} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={`删除${MEAL_LABEL[meal.slot]}`}
            onClick={() => setConfirming(true)}
          >
            <Trash2 size={15} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {confirming ? (
        <div style={{ padding: '10px 12px' }}>
          <div className="confirm">
            <span>删除「{MEAL_LABEL[meal.slot]}」后，这餐的冲突会立即重新计算。</span>
            <div className="confirm__actions">
              <button className="btn btn--danger btn--sm" onClick={() => removeMeal(meal.id)}>
                确认删除
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => setConfirming(false)}>
                取消
              </button>
            </div>
          </div>
        </div>
      ) : null}

      <div className="meal__items">
        {meal.items.length === 0 ? (
          <span className="meal__empty">还没有食物。点右上角 ＋ 从食物库挑两样。</span>
        ) : null}

        {meal.items.map((item) => {
          const food = FOOD_BY_ID[item.foodId]
          if (!food) return null
          const isFlagged = flagged.has(`${meal.id}:${item.foodId}`)
          const isEditing = editing === item.uid
          return (
            <span
              key={item.uid}
              className={`food-chip${isFlagged ? ' is-flagged' : ''}`}
            >
              <span>{food.name}</span>
              <span className="food-chip__g">
                {isEditing ? (
                  <input
                    type="number"
                    min={1}
                    max={2000}
                    defaultValue={item.grams}
                    autoFocus
                    aria-label={`${food.name}克数`}
                    onBlur={(e) => {
                      setFoodGrams(meal.id, item.uid, Number(e.target.value))
                      setEditing(null)
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
                      if (e.key === 'Escape') setEditing(null)
                    }}
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setEditing(item.uid)}
                    aria-label={`修改${food.name}份量`}
                  >
                    {item.grams}g
                  </button>
                )}
              </span>
              <button
                type="button"
                className="food-chip__x"
                aria-label={`移除${food.name}`}
                onClick={() => {
                  removeFood(meal.id, item.uid)
                  toast(`已移除 ${food.name}`)
                }}
              >
                <X size={12} strokeWidth={2} />
              </button>
            </span>
          )
        })}

        <button
          type="button"
          className="btn btn--quiet btn--sm"
          onClick={() => openPicker(meal.id)}
        >
          <Plus size={14} strokeWidth={2} />
          添加
        </button>
      </div>

      <NutrientBars meal={meal} watches={watches} emphasis={linked} />

      {findings.length > 0 ? (
        <div className="meal__link">
          {findings.slice(0, 2).map((f) => (
            <span key={f.id} className={`level level--${f.level}`} style={{ height: 20 }}>
              <LevelGlyph level={f.level} size={12} />
              {f.topic}
            </span>
          ))}
          {findings.length > 2 ? (
            <span className="meal__link-text">+{findings.length - 2}</span>
          ) : null}
          <span className="meal__link-line" />
        </div>
      ) : null}
    </div>
  )
}
