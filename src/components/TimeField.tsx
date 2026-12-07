import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'

/**
 * 24 小时制时间输入。
 * 不用原生 input[type=time]：它会跟随浏览器区域设置显示 AM/PM，
 * 与全站等宽 24 小时制不一致。这里接受 "1830" / "18:30" / "830" 三种写法。
 */
export function normalizeTime(raw: string): string | null {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return null
  let h: number
  let m: number
  if (digits.length <= 2) {
    h = Number(digits)
    m = 0
  } else if (digits.length === 3) {
    h = Number(digits.slice(0, 1))
    m = Number(digits.slice(1))
  } else {
    h = Number(digits.slice(0, 2))
    m = Number(digits.slice(2, 4))
  }
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null
  if (h > 23 || m > 59) return null
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function TimeField({
  value,
  onCommit,
  label,
  className = 'input input--mono',
  style,
}: {
  value: string
  onCommit: (next: string) => void
  label: string
  className?: string
  style?: CSSProperties
}) {
  const [draft, setDraft] = useState(value)

  useEffect(() => setDraft(value), [value])

  return (
    <input
      className={className}
      style={style}
      value={draft}
      inputMode="numeric"
      maxLength={5}
      placeholder="HH:mm"
      aria-label={label}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        const next = normalizeTime(draft)
        if (next) {
          onCommit(next)
          setDraft(next)
        } else {
          setDraft(value)
        }
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') (e.target as HTMLInputElement).blur()
      }}
    />
  )
}
