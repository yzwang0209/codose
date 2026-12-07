/**
 * 手绘插画库
 *
 * 统一规范：
 * - 2px 墨色描边、圆头圆角，形状略带倾斜，避免机械感
 * - 每种插画最多三个填充色 + 一个高光色
 * - 只做装饰与识别，不承载信息；所有图形 aria-hidden，
 *   需要语义的地方由旁边的文字承担
 */
import type { FoodGroup, MealSlot } from '../lib/types'

const C = {
  ink: '#22302A',
  deep: '#1F5C4A',
  green: '#3E7A63',
  sage: '#9CC7B0',
  mint: '#DCEAE2',
  cream: '#FFF6E6',
  paper: '#FFFCF4',
  apricot: '#E8A87C',
  peach: '#F7DCC8',
  amber: '#E9C46A',
  butter: '#F8EBCB',
  tomato: '#D9705F',
  blush: '#F4D8D1',
  sky: '#8FB8CE',
  mist: '#DEECF2',
  olive: '#8A9A5B',
}

type IconProps = { size?: number; className?: string }

/* ------------------------------------------------------------------ */
/* 大插画：页面头部                                                    */
/* ------------------------------------------------------------------ */

/** 今日页：一碗菜、一瓶药、一条时间线 */
export function HeroDose({ className }: IconProps) {
  return (
    <svg
      viewBox="0 0 200 120"
      className={className}
      aria-hidden
      focusable="false"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <ellipse cx="100" cy="70" rx="92" ry="46" fill={C.peach} opacity="0.55" />
      <ellipse cx="100" cy="92" rx="66" ry="10" fill={C.apricot} opacity="0.18" />

      {/* 时间弧 */}
      <path
        d="M34 96c18 8 42 10 66 10s48-2 66-10"
        stroke={C.deep}
        strokeWidth="1.6"
        strokeDasharray="2 6"
        opacity="0.5"
      />
      <rect x="44" y="99" width="7" height="7" rx="2" fill={C.deep} />
      <circle cx="100" cy="105" r="3.4" fill={C.paper} stroke={C.deep} strokeWidth="1.6" />
      <rect x="146" y="99" width="7" height="7" rx="2" fill={C.deep} opacity="0.4" />

      {/* 碗 */}
      <path
        d="M30 62h54c0 17-12 28-27 28S30 79 30 62Z"
        fill={C.cream}
        stroke={C.ink}
        strokeWidth="2"
      />
      <path d="M27 62h60" stroke={C.ink} strokeWidth="2" />
      <path
        d="M40 57c4-9 12-9 15 0M58 57c5-11 13-11 17 0"
        stroke={C.green}
        strokeWidth="2.4"
      />
      <path d="M47 62c2 4 6 6 10 6" stroke={C.sage} strokeWidth="2" opacity="0.8" />
      <path
        d="M50 44c-4-4-3-9 0-12M62 43c-3-5-1-9 2-11"
        stroke={C.sage}
        strokeWidth="1.8"
        opacity="0.85"
      />

      {/* 药瓶 */}
      <rect x="130" y="36" width="34" height="52" rx="7" fill={C.mint} stroke={C.ink} strokeWidth="2" />
      <rect x="135" y="26" width="24" height="11" rx="3.5" fill={C.sage} stroke={C.ink} strokeWidth="2" />
      <rect x="136" y="52" width="22" height="24" rx="3" fill={C.paper} stroke={C.ink} strokeWidth="1.4" />
      <path d="M147 58v12M141 64h12" stroke={C.tomato} strokeWidth="2.4" />

      {/* 胶囊 */}
      <g transform="rotate(-18 118 86)">
        <rect x="105" y="80" width="26" height="12" rx="6" fill={C.tomato} stroke={C.ink} strokeWidth="1.8" />
        <path d="M118 80v12" stroke={C.ink} strokeWidth="1.8" />
        <path d="M108 84.4c2.6-1.6 4.6-1.6 7 0" stroke={C.paper} strokeWidth="1.4" opacity="0.7" />
      </g>

      {/* 星星 */}
      <path d="M172 30l1.8 4.4L178 36l-4.2 1.6L172 42l-1.8-4.4L166 36l4.2-1.6Z" fill={C.amber} />
      <path d="M24 30l1.2 3 3 1.2-3 1.2-1.2 3-1.2-3-3-1.2 3-1.2Z" fill={C.tomato} opacity="0.75" />
    </svg>
  )
}

/** 一周页：纸张上的曲线 + 叶子 */
export function HeroWeek({ className }: IconProps) {
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="100" cy="68" rx="90" ry="44" fill={C.mist} opacity="0.7" />
      <g transform="rotate(-3 100 64)">
        <rect x="34" y="24" width="132" height="78" rx="8" fill={C.paper} stroke={C.ink} strokeWidth="2" />
        <path d="M34 40h132" stroke={C.ink} strokeWidth="1.6" opacity="0.5" />
        <circle cx="45" cy="32" r="2.6" fill={C.tomato} />
        <circle cx="54" cy="32" r="2.6" fill={C.amber} />
        <circle cx="63" cy="32" r="2.6" fill={C.sage} />
        <path d="M46 88l18-16 14 8 18-26 16 12 20-22" stroke={C.deep} strokeWidth="2.4" />
        <path d="M46 88l18-16 14 8 18-26 16 12 20-22v36H46Z" fill={C.sage} opacity="0.18" />
        <circle cx="132" cy="66" r="4" fill={C.apricot} stroke={C.ink} strokeWidth="1.6" />
        <path d="M48 92h104" stroke={C.ink} strokeWidth="1.4" opacity="0.25" />
      </g>
      <path d="M158 92c8-2 14-8 16-16 2 9-2 16-9 19Z" fill={C.sage} stroke={C.ink} strokeWidth="1.6" />
      <path d="M162 88c-2 5-2 9-1 12" stroke={C.deep} strokeWidth="1.4" />
      <path d="M26 34l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6Z" fill={C.amber} />
    </svg>
  )
}

/** 用药页：药瓶、便签与对勾 */
export function HeroMeds({ className }: IconProps) {
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="98" cy="70" rx="90" ry="44" fill={C.butter} opacity="0.65" />

      {/* 便签 */}
      <g transform="rotate(-6 70 58)">
        <rect x="34" y="26" width="62" height="72" rx="6" fill={C.paper} stroke={C.ink} strokeWidth="2" />
        <path d="M46 44h34M46 54h26M46 64h30" stroke={C.ink} strokeWidth="1.6" opacity="0.35" />
        <path d="M46 76l6 6 12-13" stroke={C.deep} strokeWidth="2.4" />
      </g>

      {/* 药瓶 */}
      <g transform="rotate(4 130 62)">
        <rect x="108" y="38" width="42" height="58" rx="8" fill={C.mint} stroke={C.ink} strokeWidth="2" />
        <rect x="114" y="26" width="30" height="13" rx="4" fill={C.apricot} stroke={C.ink} strokeWidth="2" />
        <rect x="115" y="54" width="28" height="26" rx="3" fill={C.paper} stroke={C.ink} strokeWidth="1.4" />
        <path d="M129 60v14M122 67h14" stroke={C.deep} strokeWidth="2.4" />
      </g>

      {/* 药片 */}
      <circle cx="160" cy="92" r="8" fill={C.butter} stroke={C.ink} strokeWidth="1.8" />
      <path d="M154 86l12 12" stroke={C.ink} strokeWidth="1.6" />
      <path d="M168 34l1.6 4.2 4.2 1.6-4.2 1.6-1.6 4.2-1.6-4.2-4.2-1.6 4.2-1.6Z" fill={C.tomato} opacity="0.8" />
    </svg>
  )
}

/** 关于页：摊开的册子与叶枝 */
export function HeroAbout({ className }: IconProps) {
  return (
    <svg viewBox="0 0 200 120" className={className} aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="100" cy="70" rx="90" ry="44" fill={C.mint} opacity="0.8" />
      <path d="M40 74c14-8 30-9 44-3v34c-14-6-30-5-44 3Z" fill={C.paper} stroke={C.ink} strokeWidth="2" />
      <path d="M160 74c-14-8-30-9-44-3v34c14-6 30-5 44 3Z" fill={C.paper} stroke={C.ink} strokeWidth="2" />
      <path d="M84 71v34M116 71v34" stroke={C.ink} strokeWidth="1.6" opacity="0.5" />
      <path d="M50 84h24M50 92h20M126 84h24M130 92h20" stroke={C.ink} strokeWidth="1.5" opacity="0.3" />
      <path d="M84 71c-6-8-16-10-24-8M116 71c6-8 16-10 24-8" stroke={C.ink} strokeWidth="1.6" opacity="0.35" />

      {/* 叶枝 */}
      <path d="M150 40c2-14 10-22 22-24" stroke={C.deep} strokeWidth="2" />
      <path d="M158 34c-1-7 2-12 8-14 1 7-2 12-8 14Z" fill={C.sage} stroke={C.ink} strokeWidth="1.5" />
      <path d="M152 30c-6-2-9-6-9-12 6 1 9 5 9 12Z" fill={C.sage} stroke={C.ink} strokeWidth="1.5" />
      <path d="M30 40l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6Z" fill={C.amber} />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* 空状态插画                                                          */
/* ------------------------------------------------------------------ */

export function EmptyDayArt({ size = 96 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="60" r="44" fill={C.butter} opacity="0.55" />
      <circle cx="60" cy="58" r="30" fill={C.cream} stroke={C.ink} strokeWidth="2.2" />
      <circle cx="60" cy="58" r="24" stroke={C.ink} strokeWidth="1.2" opacity="0.18" />
      {/* 指针 */}
      <path d="M60 40v18l12 8" stroke={C.deep} strokeWidth="2.6" />
      <circle cx="60" cy="58" r="3" fill={C.deep} />
      {/* 表情 */}
      <circle cx="50" cy="62" r="1.8" fill={C.ink} />
      <circle cx="70" cy="62" r="1.8" fill={C.ink} />
      <path d="M54 70c3.4 2.4 8.6 2.4 12 0" stroke={C.ink} strokeWidth="2" />
      {/* 小勺 */}
      <g transform="rotate(28 92 88)">
        <ellipse cx="92" cy="80" rx="6" ry="8" fill={C.paper} stroke={C.ink} strokeWidth="1.8" />
        <path d="M92 88v14" stroke={C.ink} strokeWidth="2.2" />
      </g>
      <path d="M26 34l1.6 4.2 4.2 1.6-4.2 1.6L26 45.6l-1.6-4.2-4.2-1.6 4.2-1.6Z" fill={C.tomato} opacity="0.8" />
      <path d="M96 28l1.2 3.2 3.2 1.2-3.2 1.2-1.2 3.2-1.2-3.2-3.2-1.2 3.2-1.2Z" fill={C.amber} />
    </svg>
  )
}

export function EmptyMedsArt({ size = 96 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="62" r="42" fill={C.mint} opacity="0.75" />
      <g transform="rotate(-5 60 62)">
        <rect x="38" y="44" width="44" height="56" rx="9" fill={C.paper} stroke={C.ink} strokeWidth="2.2" />
        <rect x="44" y="30" width="32" height="15" rx="5" fill={C.apricot} stroke={C.ink} strokeWidth="2.2" />
        <rect x="45" y="58" width="30" height="28" rx="4" fill={C.cream} stroke={C.ink} strokeWidth="1.4" />
        <path d="M60 64v14M53 71h14" stroke={C.deep} strokeWidth="2.6" />
        {/* 表情 */}
        <circle cx="52" cy="50" r="1.8" fill={C.ink} />
        <circle cx="68" cy="50" r="1.8" fill={C.ink} />
      </g>
      <path d="M26 40l1.6 4.2 4.2 1.6-4.2 1.6L26 51.6l-1.6-4.2-4.2-1.6 4.2-1.6Z" fill={C.amber} />
      <path d="M94 46l1.2 3.2 3.2 1.2-3.2 1.2L94 54.8l-1.2-3.2-3.2-1.2 3.2-1.2Z" fill={C.tomato} opacity="0.8" />
      <path d="M92 86c6-2 9-6 10-12" stroke={C.deep} strokeWidth="1.8" opacity="0.4" />
    </svg>
  )
}

export function EmptyCheckArt({ size = 84 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="60" cy="60" r="42" fill={C.mint} opacity="0.8" />
      <path d="M60 26l26 11v24c0 16-11 27-26 33-15-6-26-17-26-33V37Z" fill={C.paper} stroke={C.ink} strokeWidth="2.2" />
      <path d="M48 60l9 9 18-20" stroke={C.deep} strokeWidth="3" />
      <path d="M78 34c6-2 9-6 10-12" stroke={C.sage} strokeWidth="2" opacity="0.8" />
      <path d="M26 92l1.4 3.6 3.6 1.4-3.6 1.4L26 102l-1.4-3.6L21 97l3.6-1.4Z" fill={C.amber} />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* 面板徽章                                                            */
/* ------------------------------------------------------------------ */

type BadgeKind = 'pill' | 'clock' | 'shield' | 'gauge' | 'leaf' | 'note' | 'flask' | 'tray'
type Tone = 'mint' | 'butter' | 'blush' | 'mist' | 'peach'

const TONE: Record<Tone, { bg: string; fg: string }> = {
  mint: { bg: C.mint, fg: C.deep },
  butter: { bg: C.butter, fg: '#9A6F16' },
  blush: { bg: C.blush, fg: '#A6412F' },
  mist: { bg: C.mist, fg: '#31607A' },
  peach: { bg: C.peach, fg: '#A85A32' },
}

const BADGE_PATH: Record<BadgeKind, string> = {
  pill: 'M8 16a4 4 0 0 1 0-6l6-6a4 4 0 0 1 6 6l-6 6a4 4 0 0 1-6 0Z M11 7l6 6',
  clock: 'M12 7v5l3 2',
  shield: 'M12 4l6 2.5v5C18 16 15.4 18.6 12 20c-3.4-1.4-6-4-6-8.5v-5Z',
  gauge: 'M5 17a7 7 0 1 1 14 0 M12 13l3-3',
  leaf: 'M5 19c0-8 5-13 14-14 1 9-4 14-14 14Z M8 16c2-3 4-5 8-7',
  note: 'M6 5h12v14H6Z M9 9h6M9 13h4',
  flask: 'M10 5h4v4l4 7a2 2 0 0 1-1.8 3H7.8A2 2 0 0 1 6 16l4-7Z',
  tray: 'M4 14h4l1.5 2h5L16 14h4 M6 8h12l2 6v3H4v-3Z',
}

export function SectionBadge({
  kind,
  tone = 'mint',
  size = 30,
}: {
  kind: BadgeKind
  tone?: Tone
  size?: number
}) {
  const t = TONE[tone]
  return (
    <span className="sec-badge" style={{ background: t.bg, width: size, height: size }} aria-hidden>
      <svg width={size * 0.62} height={size * 0.62} viewBox="0 0 24 24" fill="none">
        <path
          d={BADGE_PATH[kind]}
          stroke={t.fg}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {kind === 'clock' ? <circle cx="12" cy="12" r="8.4" stroke={t.fg} strokeWidth="1.9" /> : null}
        {kind === 'gauge' ? <circle cx="12" cy="17" r="1.6" fill={t.fg} /> : null}
        {kind === 'shield' ? <path d="M9.4 12.6l1.9 1.9 3.5-4" stroke={t.fg} strokeWidth="2" strokeLinecap="round" /> : null}
      </svg>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* 餐次图标                                                            */
/* ------------------------------------------------------------------ */

export function MealGlyph({ slot, size = 18 }: { slot: MealSlot; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none' as const,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  if (slot === 'breakfast') {
    return (
      <svg {...common}>
        <path d="M4 16h16" stroke={C.deep} strokeWidth="1.9" />
        <path d="M7 16a5 5 0 0 1 10 0" fill={C.butter} stroke={C.deep} strokeWidth="1.9" />
        <path d="M12 6v2M6.5 8.5l1.4 1.4M17.5 8.5l-1.4 1.4" stroke={C.apricot} strokeWidth="1.9" />
      </svg>
    )
  }
  if (slot === 'lunch') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="4.6" fill={C.amber} stroke={C.ink} strokeWidth="1.7" />
        <path
          d="M12 3.4v2M12 18.6v2M3.4 12h2M18.6 12h2M6 6l1.4 1.4M16.6 16.6L18 18M18 6l-1.4 1.4M7.4 16.6L6 18"
          stroke={C.apricot}
          strokeWidth="1.8"
        />
      </svg>
    )
  }
  if (slot === 'dinner') {
    return (
      <svg {...common}>
        <path
          d="M20 14.5A8 8 0 0 1 9.5 4 8.2 8.2 0 1 0 20 14.5Z"
          fill={C.mist}
          stroke={C.ink}
          strokeWidth="1.7"
        />
        <circle cx="17.4" cy="6.4" r="1" fill={C.amber} />
        <circle cx="20.4" cy="9.2" r="0.7" fill={C.amber} />
      </svg>
    )
  }
  return (
    <svg {...common}>
      <path
        d="M12 20c-3.6 0-6-2.3-6-5.4C6 11 9 8 12 4c3 4 6 7 6 10.6 0 3.1-2.4 5.4-6 5.4Z"
        fill={C.blush}
        stroke={C.ink}
        strokeWidth="1.7"
      />
      <path d="M12 8c0 4-.6 7-2 9" stroke={C.tomato} strokeWidth="1.6" opacity="0.7" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* 食物分组图标：双色填充，便于在一长串名字里快速定位                  */
/* ------------------------------------------------------------------ */

export function GroupIcon({ group, size = 34 }: { group: FoodGroup; size?: number }) {
  const s = size
  const common = {
    width: s,
    height: s,
    viewBox: '0 0 32 32',
    fill: 'none' as const,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true,
  }
  switch (group) {
    case '叶菜':
      return (
        <svg {...common}>
          <path d="M6 25C6 15 12 8 26 6c1 12-6 19-20 19Z" fill={C.sage} stroke={C.ink} strokeWidth="1.9" />
          <path d="M9 22c4-6 8-10 14-13" stroke={C.deep} strokeWidth="1.7" />
        </svg>
      )
    case '谷薯':
      return (
        <svg {...common}>
          <path d="M5 16h22c0 6.2-4.9 10-11 10S5 22.2 5 16Z" fill={C.cream} stroke={C.ink} strokeWidth="1.9" />
          <path d="M9.5 16c1.4-2.8 3.7-4.2 6.5-4.2s5.1 1.4 6.5 4.2" fill={C.butter} stroke={C.ink} strokeWidth="1.7" />
          <path d="M12 8.6l1.1 1.2M16 7.2l.7 1.4M20 8.6l-1.1 1.2" stroke={C.deep} strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      )
    case '根茎':
      return (
        <svg {...common}>
          <path d="M13 12l8 9c2 2.4 1 6-2.4 6.4-2 .3-3-.7-4.4-2.2L6 16Z" fill={C.apricot} stroke={C.ink} strokeWidth="1.9" />
          <path d="M13 12c-1-3 0-6 3-8 2 2 2.6 5 1.6 8Z" fill={C.sage} stroke={C.ink} strokeWidth="1.7" />
          <path d="M10 19l5 4" stroke={C.paper} strokeWidth="1.4" opacity="0.8" />
        </svg>
      )
    case '菌菇':
      return (
        <svg {...common}>
          <path d="M5.5 15.5c0-5.2 4.7-8.5 10.5-8.5s10.5 3.3 10.5 8.5Z" fill={C.peach} stroke={C.ink} strokeWidth="1.9" />
          <path d="M13 15.5v7.2c0 2 1.3 3.3 3 3.3s3-1.3 3-3.3v-7.2" fill={C.cream} stroke={C.ink} strokeWidth="1.9" />
          <circle cx="12" cy="11" r="1.2" fill={C.paper} />
          <circle cx="18.5" cy="10" r="1" fill={C.paper} />
        </svg>
      )
    case '豆制品':
      return (
        <svg {...common}>
          <path d="M5 11l10-5 12 5-11 5Z" fill={C.cream} stroke={C.ink} strokeWidth="1.9" />
          <path d="M5 11v10l11 5V16Z" fill={C.butter} stroke={C.ink} strokeWidth="1.9" />
          <path d="M27 11v10l-11 5V16Z" fill={C.peach} stroke={C.ink} strokeWidth="1.9" />
        </svg>
      )
    case '发酵':
      return (
        <svg {...common}>
          <rect x="9" y="9" width="14" height="17" rx="4" fill={C.peach} stroke={C.ink} strokeWidth="1.9" />
          <rect x="10" y="5" width="12" height="5" rx="2" fill={C.apricot} stroke={C.ink} strokeWidth="1.8" />
          <circle cx="14" cy="17" r="1.4" fill={C.paper} />
          <circle cx="18" cy="21" r="1.1" fill={C.paper} />
        </svg>
      )
    case '乳制品':
      return (
        <svg {...common}>
          <path d="M11 4h10v5l3 5v15H8V14l3-5Z" fill={C.paper} stroke={C.ink} strokeWidth="1.9" />
          <path d="M11 4h10v5H11Z" fill={C.mist} stroke={C.ink} strokeWidth="1.8" />
          <path d="M8 16h16" stroke={C.sky} strokeWidth="1.8" />
          <circle cx="16" cy="21" r="2.4" fill={C.mist} stroke={C.sky} strokeWidth="1.4" />
        </svg>
      )
    case '肉蛋':
      return (
        <svg {...common}>
          <path
            d="M16 5c5 0 9 4.4 9 10.4S20.6 27 16 27 7 21.4 7 15.4 11 5 16 5Z"
            fill={C.cream}
            stroke={C.ink}
            strokeWidth="1.9"
          />
          <circle cx="16.6" cy="17.4" r="4.6" fill={C.butter} stroke={C.apricot} strokeWidth="1.6" />
          <path d="M12.6 9.6c-1.2 1.8-1.8 3.6-1.8 5.4" stroke={C.paper} strokeWidth="1.6" opacity="0.9" />
        </svg>
      )
    case '海藻':
      return (
        <svg {...common}>
          <path d="M10 27c-2-6-2-11 0-18 2 7 2 12 0 18Z" fill={C.green} stroke={C.ink} strokeWidth="1.8" />
          <path d="M16 27c-1.4-8-1.4-14 1-19 1.8 6 1.4 13-1 19Z" fill={C.sage} stroke={C.ink} strokeWidth="1.8" />
          <path d="M22 27c-1.6-5-1-10 1-13 1.4 4 1 8-1 13Z" fill={C.olive} stroke={C.ink} strokeWidth="1.8" />
        </svg>
      )
    case '水果':
      return (
        <svg {...common}>
          <circle cx="16" cy="18" r="9" fill={C.amber} stroke={C.ink} strokeWidth="1.9" />
          <circle cx="16" cy="18" r="4" fill={C.butter} stroke={C.paper} strokeWidth="1.2" />
          <path d="M16 9V5M16 5c3-2 5-1 6 0-1 2-3 3-6 2Z" stroke={C.deep} strokeWidth="1.8" fill={C.sage} />
          <path d="M9 18h14M16 10v16M11 13l10 10M21 13L11 23" stroke={C.paper} strokeWidth="0.9" opacity="0.55" />
        </svg>
      )
    case '饮品':
      return (
        <svg {...common}>
          <path d="M7 12h18v9a5 5 0 0 1-5 5h-8a5 5 0 0 1-5-5Z" fill={C.paper} stroke={C.ink} strokeWidth="1.9" />
          <path d="M25 14h2.5a3.5 3.5 0 0 1 0 7H25" stroke={C.ink} strokeWidth="1.8" />
          <path d="M12 8c-1.4-1.6-1.4-3 0-4M17 8c-1.4-1.6-1.4-3 0-4" stroke={C.sage} strokeWidth="1.7" />
          <path d="M8 17h16" stroke={C.apricot} strokeWidth="1.6" opacity="0.6" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <path d="M10 12h12l1.6 14H8.4Z" fill={C.mist} stroke={C.ink} strokeWidth="1.9" />
          <path d="M10.5 8h11l1 4h-13Z" fill={C.sky} stroke={C.ink} strokeWidth="1.8" />
          <circle cx="14" cy="19" r="0.9" fill={C.paper} />
          <circle cx="18" cy="22" r="0.9" fill={C.paper} />
          <circle cx="16.5" cy="16.5" r="0.9" fill={C.paper} />
        </svg>
      )
  }
}

/* ------------------------------------------------------------------ */
/* 小贴纸                                                              */
/* ------------------------------------------------------------------ */

export function SparkSticker({ size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" fill="none">
      <path d="M12 3l2.2 5.6L20 10.8l-5.8 2.2L12 19l-2.2-6L4 10.8l5.8-2.2Z" fill={C.amber} stroke={C.ink} strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M19 17l.9 2.1 2.1.9-2.1.9L19 23l-.9-2.1-2.1-.9 2.1-.9Z" fill={C.tomato} opacity="0.85" />
    </svg>
  )
}

export function BulbSticker({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 3a6 6 0 0 1 3.6 10.8c-.7.6-1.1 1.2-1.1 2.2H9.5c0-1-.4-1.6-1.1-2.2A6 6 0 0 1 12 3Z" fill={C.butter} stroke={C.ink} strokeWidth="1.7" />
      <path d="M9.8 19h4.4M10.6 21.4h2.8" stroke={C.ink} strokeWidth="1.7" />
      <path d="M12 7v3" stroke={C.apricot} strokeWidth="1.6" />
    </svg>
  )
}

export function ShieldSticker({ size = 22 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden focusable="false" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 2.6l7 3v5.2c0 4.6-3 8-7 9.6-4-1.6-7-5-7-9.6V5.6Z" fill={C.blush} stroke={C.ink} strokeWidth="1.7" />
      <path d="M9 11.6l2.1 2.1 4-4.4" stroke={C.deep} strokeWidth="2.2" />
    </svg>
  )
}
