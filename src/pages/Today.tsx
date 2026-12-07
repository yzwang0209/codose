import { useMemo } from 'react'
import { ArrowRight, ChevronLeft, ChevronRight, Info, Pill, Plus } from 'lucide-react'
import { DRUGS, DRUG_BY_ID } from '../data/drugs'
import { RULES, RULES_BY_DRUG } from '../data/rules'
import { MEAL_SLOTS } from '../lib/types'
import { evaluateDay, dayRiskOf } from '../lib/evaluate'
import { stabilityNote, vitaminKStats } from '../lib/vitaminK'
import { formatDose, WEEKDAY } from '../lib/format'
import { addDays, format, subDays } from 'date-fns'
import { todayISO, useMeals, useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { DayTimeline } from '../components/DayTimeline'
import { ConflictCard } from '../components/ConflictCard'
import { RiskSummary } from '../components/RiskSummary'
import { StabilityMini } from '../components/StabilityMini'
import { useRoute } from '../lib/router'
import {
  EmptyCheckArt,
  HeroDose,
  SectionBadge,
  SparkSticker,
} from '../components/art'

export function TodayPage() {
  const activeDate = useStore((s) => s.activeDate)
  const regimens = useStore((s) => s.regimens)
  const days = useStore((s) => s.days)
  const isDemo = useStore((s) => s.isDemo)
  const loadExample = useStore((s) => s.loadExample)
  const addMeal = useStore((s) => s.addMeal)
  const setActiveDate = useStore((s) => s.setActiveDate)
  const meals = useMeals()
  const [, navigate] = useRoute()
  const openPicker = useUI((s) => s.openPicker)
  const toast = useUI((s) => s.toast)

  const findings = useMemo(
    () => evaluateDay({ meals, regimens }),
    [meals, regimens],
  )
  const risk = useMemo(() => dayRiskOf(findings), [findings])
  const vkStats = useMemo(() => vitaminKStats(days, activeDate), [days, activeDate])
  const note = useMemo(() => stabilityNote(vkStats), [vkStats])

  const d = new Date(`${activeDate}T00:00:00`)
  const isToday = activeDate === todayISO()

  const addNextMeal = () => {
    const used = new Set(meals.map((m) => m.slot))
    const next = MEAL_SLOTS.find((s) => !used.has(s.id))
    if (!next) {
      toast('今天的四餐都安排好了', 'alert')
      return
    }
    const id = addMeal(next.id)
    if (id) openPicker(id)
  }

  return (
    <div className="page">
      <div className="print-only print-head">
        <span className="print-head__title">同服 CoDose · 今日用药与饮食建议</span>
        <span className="print-head__meta">{activeDate}</span>
      </div>

      <header className="pagehead">
        <div>
          <div className="pagehead__meta">
            <span className="sec-label">今日 · TODAY</span>
            {isDemo ? <span className="tag tag--demo">示例数据</span> : null}
            <span className="tag tag--soft">
              {regimens.length} 种药 · {meals.length} 餐
            </span>
          </div>
          <h1 className="pagehead__title">
            今天的饭，<em>和今天的药。</em>
          </h1>
          <p className="pagehead__sub">
            把餐次与服药时间放进同一条时间轴，按剂量阈值和时间窗算出冲突。
            改动任意一项，右侧提示会立即重算。
          </p>
        </div>
        <HeroDose className="pagehead__hero" />

        <div className="pagehead__aside">
          <div className="dateblock">
            <button
              className="icon-btn"
              aria-label="前一天"
              onClick={() => setActiveDate(format(subDays(d, 1), 'yyyy-MM-dd'))}
            >
              <ChevronLeft size={16} strokeWidth={2} />
            </button>
            <div className="dateblock__main">
              <div className="dateblock__day">
                {String(d.getMonth() + 1).padStart(2, '0')}/{String(d.getDate()).padStart(2, '0')}
              </div>
              <div className="dateblock__rest">
                {WEEKDAY[d.getDay()]} · {isToday ? '今天' : '记录日'}
              </div>
            </div>
            <button
              className="icon-btn"
              aria-label="后一天"
              disabled={isToday}
              onClick={() => setActiveDate(format(addDays(d, 1), 'yyyy-MM-dd'))}
            >
              <ChevronRight size={16} strokeWidth={2} />
            </button>
          </div>
          {!isToday ? (
            <button className="btn btn--ghost btn--sm" onClick={() => setActiveDate(todayISO())}>
              回到今天
            </button>
          ) : null}
        </div>
      </header>

      {regimens.length === 0 ? (
        <div className="guide" style={{ marginTop: 16 }}>
          <span className="guide__icon">
            <SparkSticker size={19} />
          </span>
          <span>
            <strong>先加一种药，再安排今天的饭。</strong>
            没有药物时不会产生任何提示——冲突需要「药 × 餐」两边都齐。
          </span>
          <span className="guide__actions">
            <button className="btn btn--ghost btn--sm" onClick={() => navigate('meds')}>
              <Pill size={14} strokeWidth={1.9} />
              去添加药物
            </button>
            <span className="demo-pick" role="group" aria-label="载入示例场景">
              <button className="btn btn--primary btn--sm" onClick={() => loadExample('anticoag')}>
                <SparkSticker size={14} />
                示例 · 抗凝
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => loadExample('bp')}>
                降压 + 他汀
              </button>
              <button className="btn btn--ghost btn--sm" onClick={() => loadExample('cold')}>
                感冒用药
              </button>
            </span>
          </span>
        </div>
      ) : null}

      <div className="today">
        <div className="col col--left">
          <section className="panel">
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="pill" tone="mint" />
                <span className="sec-label__no">01</span> 今日用药
              </div>
              <button
                className="icon-btn"
                aria-label="管理用药"
                onClick={() => navigate('meds')}
              >
                <ArrowRight size={15} strokeWidth={1.8} />
              </button>
            </div>
            <div className="panel__body" style={{ paddingTop: 6, paddingBottom: 6 }}>
              {regimens.length === 0 ? (
                <div style={{ padding: '14px 0', fontSize: 13, color: 'var(--muted)' }}>
                  还没有添加药物。
                </div>
              ) : (
                <ul className="medlist">
                  {regimens.map((r) => {
                    const drug = DRUG_BY_ID[r.drugId]
                    if (!drug) return null
                    const ruleCount = (RULES_BY_DRUG[r.drugId] ?? []).length
                    return (
                      <li className="medlist__item" key={r.id}>
                        <span className="medlist__mark" aria-hidden />
                        <span className="medlist__main">
                          <span className="medlist__name">{drug.name}</span>
                          <span className="medlist__meta">
                            {formatDose(r.doseMg)} · {ruleCount} 条注意 · {r.times.join(' / ')}
                          </span>
                        </span>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
            <div className="panel__foot">
              <button className="link-btn" onClick={() => navigate('meds')}>
                <Plus size={13} strokeWidth={2} />
                管理用药
              </button>
              <span className="mono" style={{ fontSize: 10.5 }}>
                {regimens.length}/{DRUGS.length}
              </span>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="gauge" tone="butter" />
                <span className="sec-label__no">04</span> 今日风险
              </div>
              <span className="tag tag--soft">每日参考</span>
            </div>
            <div className="panel__body">
              <RiskSummary risk={risk} findings={findings} />
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="leaf" tone="mint" />
                <span className="sec-label__no">05</span> 维 K 稳定性
              </div>
              <button className="link-btn" onClick={() => navigate('week')}>
                一周
                <ArrowRight size={12} strokeWidth={2} />
              </button>
            </div>
            <div className="panel__body" style={{ paddingTop: 12 }}>
              <StabilityMini note={note} />
            </div>
          </section>
        </div>

        <div className="col col--main">
          <DayTimeline
            meals={meals}
            regimens={regimens}
            findings={findings}
            date={activeDate}
          />
        </div>

        <div className="col col--right" id="findings">
          <section className="panel">
            <div className="panel__head">
              <div className="panel__title">
                <SectionBadge kind="shield" tone="blush" size={28} />
                <span className="sec-label__no" style={{ fontFamily: 'var(--font-mono)' }}>
                  03
                </span>
                冲突
                <span className="mono" style={{ fontSize: 13, color: 'var(--muted)' }}>
                  {findings.length}
                </span>
              </div>
              <span className="tag tag--soft">按严重度</span>
            </div>

            <div className="panel__body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <p className="sr-only" aria-live="polite">
                当前 {findings.length} 条提示，其中避免 {findings.filter((f) => f.level === 'avoid').length} 条
              </p>

              {findings.length === 0 ? (
                <div className="nofinding nofinding--art">
                  <EmptyCheckArt size={64} />
                  <span>
                    {regimens.length === 0
                      ? '还没有药物，无法比对。先在「用药」里加上每天吃的药。'
                      : '目前的餐次与用药之间没有已知冲突。换一种食物或调整时间，可以看提示如何变化。'}
                  </span>
                </div>
              ) : (
                <div className="findings">
                  {findings.map((f) => (
                    <ConflictCard key={f.id} finding={f} />
                  ))}
                </div>
              )}

              {findings.some((f) => f.partialData) ? (
                <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
                  <Info size={11} strokeWidth={2} style={{ display: 'inline', verticalAlign: '-1px' }} />{' '}
                  标 * 的营养素含「未收录」食材，实际摄入量可能更高。
                </p>
              ) : null}
            </div>

            <div className="panel__foot">
              <button className="link-btn" onClick={() => navigate('about')}>
                证据分级怎么定的
                <ArrowRight size={12} strokeWidth={2} />
              </button>
              <span>规则 {RULES.length} 条</span>
            </div>
          </section>

          <section className="panel" style={meals.length === 0 ? { display: 'none' } : undefined}>
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="tray" tone="peach" />
                <span className="sec-label__no">06</span> 换个吃法试试
              </div>
            </div>
            <div className="panel__body" style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <button className="btn btn--ghost btn--sm" onClick={addNextMeal}>
                <Plus size={13} strokeWidth={2} />
                加一餐
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  const dinner = meals.find((m) => m.slot === 'dinner')
                  if (dinner) openPicker(dinner.id, 'grapefruit')
                  else toast('先添加晚餐', 'alert')
                }}
              >
                加半个西柚
              </button>
              <button
                className="btn btn--ghost btn--sm"
                onClick={() => {
                  const dinner = meals.find((m) => m.slot === 'dinner')
                  if (dinner) openPicker(dinner.id, 'spinach')
                  else toast('先添加晚餐', 'alert')
                }}
              >
                加一份菠菜
              </button>
            </div>
            <div className="panel__foot">
              <span>试试把西柚挪到早上，看分数怎么变</span>
            </div>
          </section>
        </div>
      </div>

      <p className="print-only print-foot">
        本工具仅用于健康教育，不构成医疗建议，不能替代医生或药师。请勿据此自行停药、换药或调整剂量。
        评分为相对参考值（最高单条 × 20 + 条数 × 2），不是医学指标。
      </p>
    </div>
  )
}
