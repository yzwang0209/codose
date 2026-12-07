import { useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { RULES_BY_DRUG } from '../data/rules'
import type { NutrientKey } from '../lib/types'
import {
  CV_LIMIT,
  MIN_SAMPLE_DAYS,
  NUTRIENT_DECIMALS,
  SPIKE_LIMIT,
  lastSevenDays,
  nutrientStats,
} from '../lib/nutrientSeries'
import { dayRiskOf, evaluateDay } from '../lib/evaluate'
import { formatNumber, shortDate, WEEKDAY } from '../lib/format'
import { useStore } from '../lib/store'
import { useRoute } from '../lib/router'
import { StabilityChart } from '../components/StabilityChart'
import { HeroWeek, SectionBadge } from '../components/art'

type NutrientTab = {
  key: NutrientKey
  label: string
  unit: string
  /** 为什么这个营养素值得看一周，而不是看某一天 */
  why: string
  sub: string
  action: string
}

const TABS: NutrientTab[] = [
  {
    key: 'vitaminK_ug',
    label: '维生素 K',
    unit: 'µg',
    why: '维生素 K 的绝对值意义有限，波动才有意义。',
    sub: '曲线是每日摄入，阴影带是近 7 天基线 ±30%。',
    action: '把绿叶菜分成每天相近的分量，别「攒着吃」；下一次复查时把最近的饮食变化告诉医生。',
  },
  {
    key: 'potassium_mg',
    label: '钾',
    unit: 'mg',
    why: '血钾偏高的人，问题通常不在某一顿，而在这周是不是顿顿都高。',
    sub: '曲线是每日钾摄入总量，阴影带是近 7 天基线 ±30%。',
    action: '把高钾食物（香蕉、土豆、菌菇、代盐）分散到不同餐次，别集中在一顿。',
  },
  {
    key: 'calcium_mg',
    label: '钙',
    unit: 'mg',
    why: '钙看的是「这周够不够」，一次吃很多吸收不了，反而挤掉同餐的铁。',
    sub: '曲线是每日钙摄入总量，阴影带是近 7 天基线 ±30%。',
    action: '奶制品、豆制品分两到三次吃，比一次吃很多吸收得更好。',
  },
  {
    key: 'iron_mg',
    label: '铁',
    unit: 'mg',
    why: '铁看的是「这周有没有吃够」，一顿猪肝补不回一周的空缺。',
    sub: '曲线是每日铁摄入总量，阴影带是近 7 天基线 ±30%。',
    action: '红肉或铁剂配一点维生素 C（橙子、青椒），避开同餐的茶与牛奶。',
  },
  {
    key: 'tyramine_mg',
    label: '酪胺',
    unit: 'mg',
    why: 'MAOI 的酪胺阈值按单餐算，峰值比平均值更危险。',
    sub: '曲线是每日酪胺摄入，发酵类食品个体差异大，读数为中位值。',
    action: '发酵食品（奶酪、腌鱼、豆豉）尽量小份，且不要和药挨着吃。',
  },
  {
    key: 'alcohol_g',
    label: '酒精',
    unit: 'g',
    why: '周总量比单次更值得看——肝脏没有「今天休息」这回事。',
    sub: '曲线是每日酒精摄入克数，阴影带是近 7 天基线 ±30%。',
    action: '把喝酒的日子记下来，一周超过两天就值得重新考虑。',
  },
]

type Note = { status: 'steady' | 'volatile' | 'insufficient'; badge: string; title: string; body: string; action: string }

function buildNote(meta: NutrientTab, stats: ReturnType<typeof nutrientStats>, withWarfarin: boolean): Note {
  if (!stats.evaluable) {
    return {
      status: 'insufficient',
      badge: '记录不足',
      title: '记录不足，暂不评估',
      body: `近 7 天只有 ${stats.sampleDays} 天有含${meta.label}的饮食记录。少于 ${MIN_SAMPLE_DAYS} 天时，任何「稳定 / 不稳定」的判断都不成立。`,
      action: `再记录两三天与${meta.label}相关的食物，这里就会给出波动指标。`,
    }
  }

  const cvHigh = stats.cv > CV_LIMIT
  const spikeHigh = stats.spike !== null && stats.spike > SPIKE_LIMIT
  const why =
    meta.key === 'vitaminK_ug' && withWarfarin
      ? `${meta.why}华法林看的是稳定，不是越低越好——骤增骤减都会让 INR 漂移。`
      : meta.why

  if (cvHigh || spikeHigh) {
    const reasons: string[] = []
    if (cvHigh) reasons.push(`变异系数 CV ${formatNumber(stats.cv, 2)}（参考 < ${CV_LIMIT}）`)
    if (spikeHigh && stats.spike !== null) {
      reasons.push(`今日是近 7 天基线的 ${formatNumber(stats.spike, 2)} 倍（参考 < ${SPIKE_LIMIT}）`)
    }
    return {
      status: 'volatile',
      badge: '波动较大',
      title: `近 7 天${meta.label}摄入波动较大`,
      body: `${reasons.join('；')}。${why}`,
      action: meta.action,
    }
  }

  /*
   * 「周均平稳」不等于「每天都不越界」。单日峰值超过基线带时要说清楚，
   * 否则用户看到 847µg 的尖峰和「参考范围内」同屏，会读成自相矛盾。
   */
  const peak = stats.series.reduce(
    (max, item) => (item.value > max.value ? item : max),
    stats.series[0] ?? { date: '', value: 0 },
  )
  const bandHigh = stats.baseline > 0 ? stats.baseline * 1.3 : null
  const peakNote =
    bandHigh !== null && peak.value > bandHigh
      ? `其中 ${shortDate(peak.date)} 单日 ${formatNumber(peak.value, 0)} ${meta.unit}，高于基线带（±30%）；但周均仍接近基线——单日尖峰与长期波动不是一回事。`
      : ''

  return {
    status: 'steady',
    badge: '较平稳',
    title: `近 7 天${meta.label}摄入较平稳`,
    body: `CV ${formatNumber(stats.cv, 2)}，今日为基线的 ${stats.spike === null ? '—' : formatNumber(stats.spike, 2)} 倍。${peakNote}${why}`,
    action: meta.action,
  }
}

export function WeekPage() {
  const activeDate = useStore((s) => s.activeDate)
  const days = useStore((s) => s.days)
  const regimens = useStore((s) => s.regimens)
  const setActiveDate = useStore((s) => s.setActiveDate)
  const [, navigate] = useRoute()

  const hasWarfarin = regimens.some((r) => r.drugId === 'warfarin')

  /** 每种营养素被当前用药命中了多少条规则——决定默认看哪一个 */
  const ruleCounts = useMemo(() => {
    const counts: Partial<Record<NutrientKey, number>> = {}
    for (const r of regimens) {
      for (const rule of RULES_BY_DRUG[r.drugId] ?? []) {
        if (rule.target.kind === 'nutrient') {
          counts[rule.target.nutrient] = (counts[rule.target.nutrient] ?? 0) + 1
        }
      }
    }
    return counts
  }, [regimens])

  const autoKey = useMemo<NutrientKey>(() => {
    if (hasWarfarin) return 'vitaminK_ug'
    let best: { key: NutrientKey; n: number } | null = null
    for (const t of TABS) {
      const n = ruleCounts[t.key] ?? 0
      if (n > 0 && (!best || n > best.n)) best = { key: t.key, n }
    }
    return best?.key ?? 'potassium_mg'
  }, [hasWarfarin, ruleCounts])

  const [picked, setPicked] = useState<NutrientKey | null>(null)
  const key = picked ?? autoKey
  const meta = TABS.find((t) => t.key === key) ?? TABS[0]
  const decimals = NUTRIENT_DECIMALS[key]

  const stats = useMemo(() => nutrientStats(days, key, activeDate), [days, key, activeDate])
  const note = useMemo(() => buildNote(meta, stats, hasWarfarin), [meta, stats, hasWarfarin])

  const rows = useMemo(() => {
    return lastSevenDays(activeDate).map((date) => {
      const meals = days[date] ?? []
      const findings = evaluateDay({ meals, regimens })
      const risk = dayRiskOf(findings)
      const value = stats.series.find((s) => s.date === date)?.value ?? 0
      return { date, risk, value, meals: meals.length }
    })
  }, [activeDate, days, regimens, stats.series])

  return (
    <div className="page">
      <header className="pagehead">
        <div>
          <div className="pagehead__meta">
            <span className="sec-label">一周 · WEEK</span>
            <span className="tag tag--soft">7 天窗口</span>
            <span className="tag tag--soft">记录 {stats.sampleDays}/7 天</span>
            <span className="tag tag--soft">正在看 · {meta.label}</span>
          </div>
          <h1 className="pagehead__title">
            看趋势，<em>不看单点。</em>
          </h1>
          <p className="pagehead__sub">{meta.sub}</p>
        </div>
        <HeroWeek className="pagehead__hero" />
      </header>

      <div className="ntabs" role="tablist" aria-label="选择要看的营养素">
        {TABS.map((t) => {
          const n = ruleCounts[t.key] ?? 0
          return (
            <button
              key={t.key}
              role="tab"
              aria-selected={t.key === key}
              className="ntab"
              data-active={t.key === key}
              data-empty={n === 0}
              onClick={() => setPicked(t.key)}
              title={
                n > 0
                  ? `你当前的用药有 ${n} 条规则与${t.label}相关`
                  : `当前用药没有涉及${t.label}的规则，仍可查看通用趋势`
              }
            >
              {t.label}
              <span className="ntab__n">{n}</span>
            </button>
          )
        })}
      </div>

      <div className="week">
        <div className="statrow">
          <div className="stat">
            <div className="stat__label">变异系数 CV</div>
            <div className="stat__value" style={{ color: stats.cv > CV_LIMIT ? 'var(--alert)' : 'var(--ink)' }}>
              {formatNumber(stats.cv, 2)}
            </div>
            <div className="stat__hint">参考 &lt; 0.50，越小越稳定</div>
          </div>
          <div className="stat">
            <div className="stat__label">今日 / 基线</div>
            <div className="stat__value">
              {stats.spike === null ? '—' : formatNumber(stats.spike, 2)}
              <span className="stat__unit">倍</span>
            </div>
            <div className="stat__hint">参考 &lt; 2.00，基线取非零中位数</div>
          </div>
          <div className="stat">
            <div className="stat__label">7 日基线</div>
            <div className="stat__value">
              {formatNumber(stats.baseline, decimals)}
              <span className="stat__unit">{meta.unit}</span>
            </div>
            <div className="stat__hint">中位数，不是平均值</div>
          </div>
        </div>

        <div className="week__grid">
          <section className="panel">
            <div className="panel__head">
              <div className="panel__title">
                <SectionBadge kind="leaf" tone="mint" size={26} />
                每日{meta.label}摄入
              </div>
              <span className="tag tag--soft">
                {meta.unit} / 日
              </span>
            </div>
            <div className="panel__body">
              <StabilityChart stats={stats} label={meta.label} decimals={decimals} />
              {stats.series.every((s) => s.value === 0) ? (
                <p style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 8 }}>
                  这 7 天还没有含{meta.label}的记录。到今日页加一份相关食物，曲线就会出现。
                </p>
              ) : null}
              {key === 'vitaminK_ug' && !hasWarfarin ? (
                <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 8, lineHeight: 1.7 }}>
                  维生素 K 的稳定性主要服务于华法林。你当前没有抗凝药，可以切到与用药相关的营养素看更有意义的趋势。
                </p>
              ) : null}
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="gauge" tone="butter" size={26} />
                稳定性结论
              </div>
            </div>
            <div className="panel__body verdict">
              <span className={`verdict__badge verdict__badge--${note.status}`}>{note.badge}</span>
              <h2 className="verdict__title">{note.title}</h2>
              <p className="verdict__body">{note.body}</p>
              <div className="advice">
                <span>{note.action}</span>
              </div>
              <div className="verdict__legend">
                <span>
                  <i className="lg-line" /> 每日摄入
                </span>
                <span>
                  <i className="lg-band" /> 基线 ±30%
                </span>
                <span>
                  <i className="lg-base" /> 中位基线
                </span>
              </div>
              <button className="link-btn" onClick={() => navigate('about')}>
                模型怎么算的
                <ArrowRight size={12} strokeWidth={2} />
              </button>
            </div>
          </section>
        </div>

        <section className="panel">
          <div className="panel__head">
            <div className="panel__title">
              <SectionBadge kind="tray" tone="blush" size={26} />
              每日风险条
            </div>
            <span className="tag tag--soft">点击某天可回到当日编辑</span>
          </div>
          <div className="panel__body">
            <div className="daybars">
              {rows.map((row) => {
                const d = new Date(`${row.date}T00:00:00`)
                const isActive = row.date === activeDate
                return (
                  <button
                    key={row.date}
                    className="daybar"
                    data-active={isActive}
                    onClick={() => {
                      setActiveDate(row.date)
                      navigate('today')
                    }}
                    aria-label={`${row.date}，风险 ${row.risk.score}，${row.risk.label}`}
                  >
                    <span className="daybar__date">
                      {shortDate(row.date)} {WEEKDAY[d.getDay()]}
                    </span>
                    <span className="daybar__track">
                      <span
                        className={`daybar__fill daybar__fill--${row.risk.band}`}
                        style={{ width: `${Math.max(2, row.risk.score)}%` }}
                      />
                    </span>
                    <span className="daybar__val">
                      {row.risk.score} · {row.risk.count} 条
                    </span>
                  </button>
                )
              })}
            </div>
            <p style={{ fontSize: 12, color: 'var(--muted)', marginTop: 12, lineHeight: 1.7 }}>
              风险条只做三段：低 / 需要注意 / 建议调整。颜色越深不代表「越危险」，只是当天提示的条数与最高分不同。
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
