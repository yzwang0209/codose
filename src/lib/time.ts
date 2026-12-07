/**
 * 时间轴计算。
 *
 * 所有时刻都表示为「当天分钟数」，跨零点的距离按 24 小时环形取最近值：
 * 23:00 服药与次日 07:00 早餐视为相隔 8 小时，而不是 16 小时。
 */

export const MINUTES_PER_DAY = 24 * 60

/** "HH:mm" → 当天分钟数；非法输入返回 NaN，由调用方校验 */
export function toMinutes(time: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim())
  if (!m) return NaN
  const h = Number(m[1])
  const min = Number(m[2])
  if (h < 0 || h > 23 || min < 0 || min > 59) return NaN
  return h * 60 + min
}

/** 分钟数 → "HH:mm" */
export function toClock(minutes: number): string {
  const normalized = ((Math.round(minutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  const h = Math.floor(normalized / 60)
  const m = normalized % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * 环形时间差：a - b，结果落在 (-720, 720]。
 * 负数表示 a 早于 b（例如餐在药之前）。
 */
export function circularDelta(a: number, b: number): number {
  const d = (((a - b) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY
  return d > MINUTES_PER_DAY / 2 ? d - MINUTES_PER_DAY : d
}

/** 时序暴露度 T：窗口内为 1，窗口外线性衰减到 0 */
export function windowFactor(deltaMinutes: number, windowHours: number): number {
  if (!Number.isFinite(deltaMinutes) || !Number.isFinite(windowHours) || windowHours <= 0) {
    return 0
  }
  const distanceHours = Math.abs(deltaMinutes) / 60
  if (distanceHours <= windowHours) return 1
  return Math.max(0, 1 - (distanceHours - windowHours) / windowHours)
}

/**
 * 判断某时刻是否落在窗口内（含衰减区）。
 * 用于时间轴上的连线：只有会产生 finding 的组合才连线。
 */
export function withinWindow(deltaMinutes: number, windowHours: number): boolean {
  return windowFactor(deltaMinutes, windowHours) > 0
}

/** 人话：服药前 4 小时 / 服药后 30 分钟 / 同一时间 */
export function formatDelta(deltaMinutes: number): string {
  const abs = Math.abs(deltaMinutes)
  if (abs < 1) return '同一时间'
  const h = Math.floor(abs / 60)
  const m = Math.round(abs % 60)
  const parts: string[] = []
  if (h > 0) parts.push(`${h} 小时`)
  if (m > 0) parts.push(`${m} 分`)
  return `${deltaMinutes < 0 ? '服药前' : '服药后'} ${parts.join(' ')}`
}

/** 短格式：4h / 30m，用于时间轴刻度旁 */
export function shortDelta(deltaMinutes: number): string {
  const abs = Math.abs(deltaMinutes)
  if (abs < 60) return `${Math.round(abs)}m`
  const h = abs / 60
  return `${Number.isInteger(h) ? h : h.toFixed(1)}h`
}
