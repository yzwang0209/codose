/**
 * 品牌标记：一条时间脊线，上方方形=药，下方圆形=餐，
 * 右侧砖红短线代表被拦下的冲突。
 */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden
      focusable="false"
    >
      <path d="M5 3.4v17.2" stroke="var(--primary)" strokeWidth="1.3" strokeLinecap="round" />
      <rect x="3" y="6" width="4" height="4" fill="var(--primary)" />
      <circle cx="5" cy="16.6" r="2.1" stroke="var(--primary)" strokeWidth="1.3" />
      <path d="M10.4 8h9.4M10.4 16.6h6" stroke="var(--ink)" strokeWidth="1.2" strokeLinecap="round" opacity="0.75" />
      <path d="M17.6 11.6v3.2" stroke="var(--alert)" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

export function Wordmark() {
  return (
    <span className="brand__text">
      <span className="brand__cn">同服</span>
      <span className="brand__en">CoDose</span>
    </span>
  )
}
