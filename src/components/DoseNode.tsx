import type { Drug, Regimen } from '../lib/types'
import { formatDose } from '../lib/format'

/** 时间轴上的服药节点：实心方块 + 药名 + 剂量 + 关联注意条数 */
export function DoseNode({
  regimen,
  drug,
  ruleCount,
}: {
  regimen: Regimen
  drug: Drug
  ruleCount: number
}) {
  return (
    <div className="dose-row">
      <span className="dose-row__name">{drug.name}</span>
      <span className="dose-row__dose">{formatDose(regimen.doseMg)}</span>
      {ruleCount > 0 ? (
        <span className="dose-row__flag">
          {ruleCount} 条饮食注意
        </span>
      ) : null}
    </div>
  )
}
