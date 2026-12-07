import type { NutrientStats } from '../lib/types'
import { formatNumber, shortDate } from '../lib/format'

/**
 * 7 日摄入曲线：手写 SVG，含基线带与今日标注。
 *
 * 原来这一张图只画维生素 K，刻度步长写死 100/200/500。泛化到钾（0–3000mg）
 * 与酒精（0–30g）之后，步长必须按数据量级算，否则要么全挤在底部，要么刻度写着 2500。
 */
export function StabilityChart({
  stats,
  label,
  decimals = 0,
}: {
  stats: NutrientStats
  label: string
  decimals?: number
}) {
  const W = 560
  const H = 230
  const M = { top: 24, right: 16, bottom: 28, left: 46 }
  const iw = W - M.left - M.right
  const ih = H - M.top - M.bottom

  const values = stats.series.map((d) => d.value)
  const rawMax = Math.max(...values, 0)

  /** 2~3 条网格线，步长取 1/2/5 × 10^n */
  const niceStep = (max: number): number => {
    const target = max > 0 ? max / 2 : 1
    const pow = 10 ** Math.floor(Math.log10(target))
    const norm = target / pow
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10
    return mult * pow
  }
  const step = niceStep(rawMax * 1.15)
  const yMax = Math.max(step * 2, Math.ceil((rawMax * 1.15) / step) * step)

  const x = (i: number) =>
    M.left + (values.length > 1 ? (i / (values.length - 1)) * iw : iw / 2)
  const y = (v: number) => M.top + ih - (v / yMax) * ih

  const line = stats.series
    .map((d, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(d.value).toFixed(1)}`)
    .join(' ')
  const area = `${line} L${x(values.length - 1).toFixed(1)} ${(M.top + ih).toFixed(1)} L${M.left} ${(M.top + ih).toFixed(1)} Z`

  const baseline = stats.baseline
  const bandTop = y(baseline * 1.3)
  const bandBottom = y(baseline * 0.7)
  const gridValues = [0, yMax / 2, yMax]

  return (
    <svg
      className="chart"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`近 7 天${label}摄入曲线，变异系数 ${stats.cv}，今日为基线的 ${stats.spike ?? '未知'} 倍`}
    >
      {/* 基线带 */}
      {baseline > 0 ? (
        <>
          <rect
            x={M.left}
            y={bandTop}
            width={iw}
            height={Math.max(0, bandBottom - bandTop)}
            fill="rgba(31,92,74,.07)"
          />
          <line
            x1={M.left}
            x2={W - M.right}
            y1={y(baseline)}
            y2={y(baseline)}
            stroke="rgba(31,92,74,.45)"
            strokeDasharray="4 4"
            strokeWidth="1"
          />
        </>
      ) : null}

      {/* 网格与刻度 */}
      {gridValues.map((v) => (
        <g key={v}>
          <line
            x1={M.left}
            x2={W - M.right}
            y1={y(v)}
            y2={y(v)}
            stroke="var(--line-soft)"
            strokeWidth="1"
          />
          <text x={M.left - 8} y={y(v) + 3} textAnchor="end">
            {formatNumber(v, decimals)}
          </text>
        </g>
      ))}

      {/* 面积与折线 */}
      <path d={area} fill="rgba(31,92,74,.10)" />
      <path d={line} fill="none" stroke="var(--primary)" strokeWidth="1.8" strokeLinejoin="round" />

      {/* 数据点 */}
      {stats.series.map((d, i) => {
        const isToday = i === stats.series.length - 1
        return (
          <g key={d.date}>
            <circle
              cx={x(i)}
              cy={y(d.value)}
              r={isToday ? 4 : 2.6}
              fill={isToday ? 'var(--primary)' : 'var(--surface)'}
              stroke="var(--primary)"
              strokeWidth="1.5"
            />
            <text x={x(i)} y={H - 10} textAnchor="middle">
              {shortDate(d.date)}
            </text>
            {isToday || d.value === rawMax ? (
              <text
                x={x(i)}
                y={y(d.value) - 9}
                textAnchor="middle"
                style={{ fill: 'var(--ink)', fontWeight: 500 }}
              >
                {formatNumber(d.value, decimals)}
              </text>
            ) : null}
          </g>
        )
      })}
    </svg>
  )
}
