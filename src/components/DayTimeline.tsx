import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { CalendarPlus } from 'lucide-react'
import type { Finding, Meal, Regimen } from '../lib/types'
import { MEAL_SLOTS } from '../lib/types'
import { DRUG_BY_ID } from '../data/drugs'
import { RULES_BY_DRUG } from '../data/rules'
import { activeNutrientWatches, findingsByMeal } from '../lib/evaluate'
import { toClock, toMinutes } from '../lib/time'
import { todayISO, useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { MealCard } from './MealCard'
import { EmptyDayArt, SectionBadge } from './art'
import { DoseNode } from './DoseNode'

interface Row {
  kind: 'dose' | 'meal'
  key: string
  minutes: number
  time: string
  regimen?: Regimen
  meal?: Meal
}

/** 时间空隙里露出的整点刻度，最多 3 个，避免噪声 */
function hourTicks(from: number, to: number): string[] {
  const out: string[] = []
  for (let m = Math.ceil(from / 60) * 60; m < to; m += 60) {
    if (m <= from) continue
    out.push(toClock(m))
    if (out.length === 3) break
  }
  return out
}

export function DayTimeline({
  meals,
  regimens,
  findings,
  date,
}: {
  meals: Meal[]
  regimens: Regimen[]
  findings: Finding[]
  date: string
}) {
  const addMeal = useStore((s) => s.addMeal)
  const hover = useUI((s) => s.hover)
  const toast = useUI((s) => s.toast)

  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date()
    return d.getHours() * 60 + d.getMinutes()
  })

  useEffect(() => {
    const t = window.setInterval(() => {
      const d = new Date()
      setNowMinutes(d.getHours() * 60 + d.getMinutes())
    }, 30_000)
    return () => window.clearInterval(t)
  }, [])

  const byMeal = useMemo(() => findingsByMeal(findings), [findings])
  const watches = useMemo(() => activeNutrientWatches(regimens), [regimens])

  /** 悬停冲突卡时，哪些食材需要标红 */
  const flagged = useMemo(() => {
    const set = new Set<string>()
    if (!hover) return set
    for (const f of findings) {
      if (f.id !== hover) continue
      for (const foodId of f.foodIds) set.add(`${f.mealId}:${foodId}`)
    }
    return set
  }, [hover, findings])

  const rows = useMemo<Row[]>(() => {
    const list: Row[] = []
    for (const meal of meals) {
      const minutes = toMinutes(meal.time)
      if (!Number.isFinite(minutes)) continue
      list.push({ kind: 'meal', key: meal.id, minutes, time: meal.time, meal })
    }
    for (const regimen of regimens) {
      for (const time of regimen.times) {
        const minutes = toMinutes(time)
        if (!Number.isFinite(minutes)) continue
        list.push({
          kind: 'dose',
          key: `${regimen.id}:${time}`,
          minutes,
          time,
          regimen,
        })
      }
    }
    return list.sort((a, b) => a.minutes - b.minutes || a.kind.localeCompare(b.kind))
  }, [meals, regimens])

  const isToday = date === todayISO()
  const showNow = isToday && rows.length > 0

  const usedSlots = new Set(meals.map((m) => m.slot))
  const missingSlots = MEAL_SLOTS.filter((s) => !usedSlots.has(s.id))

  return (
    <section className="tl" aria-label="今日时间轴">
      <div className="tl__head">
        <div className="sec-label">
          <SectionBadge kind="clock" tone="mist" />
          <span className="sec-label__no">02</span> 时间轴
        </div>
        <div className="tl__legend" aria-hidden>
          <span>
            <i className="lg-dose" /> 服药
          </span>
          <span>
            <i className="lg-meal" /> 进餐
          </span>
          <span>
            <i className="lg-now" /> 现在
          </span>
        </div>
      </div>

      <div className="tl__body">
        {rows.length === 0 ? (
          <div className="empty" style={{ padding: '32px 8px' }}>
            <div className="empty__art">
              <EmptyDayArt size={92} />
            </div>
            <h2 className="empty__title">今天还是空白的一天</h2>
            <p className="empty__text">
              先安排一顿饭，再到左侧加上正在吃的药；两者放进同一条时间轴，冲突才会浮出来。
            </p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {MEAL_SLOTS.slice(0, 3).map((slot) => (
                <button
                  key={slot.id}
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    addMeal(slot.id)
                    toast(`已添加${slot.label} ${slot.defaultTime}`)
                  }}
                >
                  <CalendarPlus size={14} strokeWidth={1.8} />
                  {slot.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ol className="tl__list">
            {rows.map((row, index) => {
              const prev = rows[index - 1]
              const gap = prev ? row.minutes - prev.minutes : 0
              const ticks = prev && gap > 40 ? hourTicks(prev.minutes, row.minutes) : []
              const showNowHere =
                showNow &&
                row.minutes > nowMinutes &&
                (!prev || prev.minutes <= nowMinutes)

              return (
                <li key={row.key} style={{ listStyle: 'none' }}>
                  {prev && gap > 40 ? (
                    <div
                      className="tl-gap"
                      style={{ '--gap': `${Math.min(48, Math.max(16, gap * 0.22))}px` } as CSSProperties}
                      aria-hidden
                    >
                      <div />
                      <div />
                      <div className="tl-gap__ticks">
                        {ticks.map((t) => (
                          <span className="tl-gap__tick" key={t}>
                            {t}
                          </span>
                        ))}

                      </div>
                    </div>
                  ) : null}

                  {showNowHere ? <NowRow minutes={nowMinutes} /> : null}

                  {row.kind === 'dose' && row.regimen ? (
                    <div className="tl-row">
                      <div className="tl-row__time">{row.time}</div>
                      <div className="tl-row__rail">
                        <span className="tl-node tl-node--dose" />
                      </div>
                      <div className="tl-row__body">
                        <DoseNode
                          regimen={row.regimen}
                          drug={DRUG_BY_ID[row.regimen.drugId]}
                          ruleCount={(RULES_BY_DRUG[row.regimen.drugId] ?? []).length}
                        />
                      </div>
                    </div>
                  ) : null}

                  {row.kind === 'meal' && row.meal ? (
                    <div className="tl-row">
                      <div className="tl-row__time">{row.time}</div>
                      <div className="tl-row__rail">
                        <span className="tl-node tl-node--meal" />
                      </div>
                      <div className="tl-row__body">
                        <MealCard
                          meal={row.meal}
                          findings={byMeal.get(row.meal.id) ?? []}
                          linked={!!hover && (byMeal.get(row.meal.id) ?? []).some((f) => f.id === hover)}
                          flagged={flagged}
                          watches={watches}
                        />
                      </div>
                    </div>
                  ) : null}
                </li>
              )
            })}

            {showNow && (!rows.length || rows[rows.length - 1].minutes < nowMinutes) ? (
              <li style={{ listStyle: 'none' }}>
                <NowRow minutes={nowMinutes} />
              </li>
            ) : null}
          </ol>
        )}
      </div>

      <div className="tl__foot">
        {rows.length > 0
          ? missingSlots.map((slot) => (
          <button
            key={slot.id}
            className="btn btn--ghost btn--sm"
            onClick={() => {
              addMeal(slot.id)
              toast(`已添加${slot.label} ${slot.defaultTime}`)
            }}
          >
              <CalendarPlus size={13} strokeWidth={1.8} />
              {slot.label}
            </button>
            ))
          : null}
        <span className="tl__foot-hint">
          {findings.length > 0 ? `${findings.length} 条提示` : '暂无提示'}
        </span>
      </div>
    </section>
  )
}

function NowRow({ minutes }: { minutes: number }) {
  return (
    <div className="tl-now" aria-hidden>
      <div className="tl-now__time">{toClock(minutes)}</div>
      <div className="tl-now__rail" />
      <div className="tl-now__tag">现在</div>
    </div>
  )
}
