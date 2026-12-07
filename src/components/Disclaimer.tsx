import { ShieldSticker } from './art'

export const DISCLAIMER_TEXT =
  '本工具仅用于健康教育，不构成医疗建议，不能替代医生或药师。请勿据此自行停药、换药或调整剂量。'

export function Disclaimer({ compact = false }: { compact?: boolean }) {
  return (
    <div className="disclaimer" style={compact ? { padding: 12, fontSize: 12.5 } : undefined}>
      <span className="disclaimer__icon">
        <ShieldSticker size={18} />
      </span>
      <div>
        {compact ? null : <strong>这不是医疗建议</strong>}
        {DISCLAIMER_TEXT}
      </div>
    </div>
  )
}
