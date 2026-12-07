import { ArrowUpRight } from 'lucide-react'
import type { StabilityNote } from '../lib/vitaminK'
import { formatNumber } from '../lib/format'
import { useUI } from '../lib/ui'

/** 侧栏的稳定性迷你卡：7 点折线 + 一个结论 + 入口 */
export function StabilityMini({ note }: { note: StabilityNote }) {
  const openStability = useUI((s) => s.openStability)
  const { stats } = note
  const values = stats.series.map((d) => d.value)
  const max = Math.max(...values, 1)
  const w = 200
  const h = 42
  const step = values.length > 1 ? w / (values.length - 1) : w
  const pts = values.map((v, i) => [i * step, h - 5 - (v / max) * (h - 10)] as const)
  const path = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  const area = `${path} L${w} ${h} L0 ${h} Z`
  const baselineY = h - 5 - (stats.mean / max) * (h - 10)

  const tone =
    note.status === 'volatile' ? 'avoid' : note.status === 'steady' ? 'primary' : 'muted'

  return (
    <button
      type="button"
      className="mini"
      onClick={openStability}
      style={{ textAlign: 'left', width: '100%' }}
      aria-label="查看维生素 K 稳定性说明"
    >
      <span className="mini__top">
        <span className="label" style={{ letterSpacing: '0.06em' }}>
          维 K 稳定性
        </span>
        <span
          className="tag"
          style={{
            color: tone === 'avoid' ? 'var(--alert)' : tone === 'primary' ? 'var(--primary)' : 'var(--muted)',
            borderColor: 'currentColor',
            background: 'transparent',
          }}
        >
          {note.badge}
        </span>
      </span>

      <svg className="mini__spark" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" aria-hidden>
        <path d={area} fill="rgba(31,92,74,.08)" />
        <line
          x1="0"
          x2={w}
          y1={baselineY}
          y2={baselineY}
          stroke="var(--line-strong)"
          strokeDasharray="3 3"
          strokeWidth="1"
        />
        <path d={path} fill="none" stroke="var(--primary)" strokeWidth="1.4" strokeLinejoin="round" />
        {pts.map(([x, y], i) => (
          <circle
            key={i}
            cx={x}
            cy={y}
            r={i === pts.length - 1 ? 2.6 : 1.5}
            fill={i === pts.length - 1 ? 'var(--primary)' : 'var(--surface)'}
            stroke="var(--primary)"
            strokeWidth="1.2"
          />
        ))}
      </svg>

      <span className="mini__value">
        CV {formatNumber(stats.cv, 2)}
        <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 8 }}>
          spike {stats.spike === null ? '—' : formatNumber(stats.spike, 2)}
        </span>
      </span>

      <span className="mini__hint">
        {note.status === 'insufficient'
          ? `仅 ${stats.sampleDays} 天记录，暂不评估`
          : note.status === 'volatile'
            ? '波动偏大：保持每天分量相近'
            : '近 7 天平稳，保持现在的分量'}
        <ArrowUpRight size={12} strokeWidth={2} style={{ display: 'inline', marginLeft: 4, verticalAlign: '-2px' }} />
      </span>
    </button>
  )
}
