import type { DayRisk, Finding } from '../lib/types'
import { LEVEL_LABEL } from '../lib/format'

/** 三段式风险摘要：不用圆形仪表盘，用文字等级 + 分段条 */
export function RiskSummary({ risk, findings }: { risk: DayRisk; findings: Finding[] }) {
  const counts: Record<'avoid' | 'caution' | 'record', number> = {
    avoid: findings.filter((f) => f.level === 'avoid').length,
    caution: findings.filter((f) => f.level === 'caution').length,
    record: findings.filter((f) => f.level === 'record').length,
  }
  const tone = risk.band === 'adjust' ? 'adjust' : risk.band === 'watch' ? 'watch' : 'low'
  const bands: { key: 'low' | 'watch' | 'adjust'; label: string }[] = [
    { key: 'low', label: '低' },
    { key: 'watch', label: '注意' },
    { key: 'adjust', label: '调整' },
  ]

  return (
    <div className="risk">
      <div className="risk__row">
        <span className="risk__value">{risk.score}</span>
        <span className="risk__unit">/ 100</span>
        <span className={`risk__label risk__label--${tone}`}>{risk.label}</span>
      </div>

      <div className="riskbar" role="img" aria-label={`今日风险 ${risk.score} 分，${risk.label}`}>
        <span className={`riskbar__fill riskbar__fill--${tone}`} style={{ width: risk.score > 0 ? `${Math.max(3, risk.score)}%` : '0%' }} />
        <span className="riskbar__tick" style={{ left: '35%' }} />
        <span className="riskbar__tick" style={{ left: '65%' }} />
      </div>

      <div className="riskbands" aria-hidden>
        {bands.map((b) => (
          <span key={b.key} className={b.key === tone ? 'is-on' : ''} data-band={b.key}>
            {b.label}
          </span>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        {(['avoid', 'caution', 'record'] as const).map((level) =>
          counts[level] > 0 ? (
            <span
              key={level}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 11.5,
                color: 'var(--muted)',
              }}
            >
              <i className={`level-dot level-dot--${level}`} />
              {LEVEL_LABEL[level]} {counts[level]}
            </span>
          ) : null,
        )}
        {findings.length === 0 ? (
          <span style={{ fontSize: 11.5, color: 'var(--muted)' }}>今天还没有提示</span>
        ) : null}
      </div>

      <p className="risk__note">
        {findings.length === 0
          ? '还没有提示。加一种药、再安排一餐，这里就会开始计算。'
          : `参考分 = 最高单条 ${risk.maxScore.toFixed(2)} × 20 + min(条数, 5) × 2。分数只用来比较「今天」与「昨天」，不是医学指标。`}
      </p>
    </div>
  )
}
