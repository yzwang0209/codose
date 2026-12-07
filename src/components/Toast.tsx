import { Check, TriangleAlert } from 'lucide-react'
import { useUI } from '../lib/ui'

export function Toaster() {
  const toasts = useUI((s) => s.toasts)
  if (toasts.length === 0) return null
  return (
    <div className="toaster" role="status" aria-live="polite">
      {toasts.map((t) => (
        <div className="toast" key={t.id}>
          {t.tone === 'alert' ? (
            <TriangleAlert size={14} strokeWidth={2} color="#f0b4a9" />
          ) : (
            <Check size={14} strokeWidth={2.4} />
          )}
          {t.text}
        </div>
      ))}
    </div>
  )
}
