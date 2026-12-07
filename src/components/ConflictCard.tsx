import { useEffect, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import type { Finding } from '../lib/types'
import { PRODUCT_BY_ID } from '../data/products'
import { EVIDENCE_LABEL, LEVEL_LABEL } from '../lib/format'
import { formatDelta } from '../lib/time'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { EVIDENCE_ICON, LevelGlyph } from './icons'

export function ConflictCard({ finding }: { finding: Finding }) {
  const openFinding = useUI((s) => s.openFinding)
  const setHover = useUI((s) => s.setHover)
  const hover = useUI((s) => s.hover)
  const [fresh, setFresh] = useState(true)

  /** 这条药是由哪个商品药展开的（如「感冒灵颗粒」） */
  const viaProductId = useStore(
    (s) => s.regimens.find((r) => r.drugId === finding.drugId && r.viaProductId)?.viaProductId,
  )
  const viaName = viaProductId ? PRODUCT_BY_ID[viaProductId]?.name : undefined

  useEffect(() => {
    const t = window.setTimeout(() => setFresh(false), 700)
    return () => window.clearTimeout(t)
  }, [])

  const EvidenceIcon = EVIDENCE_ICON[finding.evidence]
  const foodLabel =
    finding.foodNames.length > 1
      ? `${finding.foodNames[0]} 等 ${finding.foodNames.length} 样`
      : (finding.foodNames[0] ?? '这一餐')

  return (
    <button
      type="button"
      className={[
        'finding',
        `finding--${finding.level}`,
        hover === finding.id ? 'is-active' : '',
        fresh ? 'finding--new' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onClick={() => openFinding(finding)}
      onMouseEnter={() => setHover(finding.id)}
      onMouseLeave={() => setHover(null)}
      onFocus={() => setHover(finding.id)}
      onBlur={() => setHover(null)}
      aria-label={`${foodLabel}与${finding.drugName}，等级${LEVEL_LABEL[finding.level]}，查看依据`}
    >
      <div className="finding__top">
        <span className={`level level--${finding.level}`}>
          <LevelGlyph level={finding.level} />
          {LEVEL_LABEL[finding.level]}
        </span>
        <span className="tag tag--soft">{finding.topic}</span>
      </div>

      <div className="finding__title">
        {foodLabel}
        <span className="x">×</span>
        {finding.drugName}
        {viaName ? (
          <span className="finding__via" title={`由${viaName}展开`}>
            来自 {viaName}
          </span>
        ) : null}
      </div>

      <p className="finding__mech">{finding.mechanism}</p>

      <div className="finding__foot">
        <span>
          {formatDelta(finding.deltaMinutes)} · 分数 {finding.score.toFixed(2)}
        </span>
        <span className="go">
          <EvidenceIcon size={12} strokeWidth={1.8} />
          {EVIDENCE_LABEL[finding.evidence]}
          <ArrowRight size={13} strokeWidth={2} />
        </span>
      </div>
    </button>
  )
}
