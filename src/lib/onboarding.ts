/**
 * 首次启动引导：步骤定义与纯逻辑。
 *
 * 设计决定
 * - 用「真实界面 + 高亮目标」的静态图，而不是只写「点顶部第三个标签」。
 *   图和文分工：图告诉你「长什么样、在哪一块」，文字说「为什么」。
 * - 桌面 5 步、移动 3 步。移动端是单栏，冲突区在很下面，所以只讲三件事：
 *   底部条能直达、药在哪加、饭在哪记。
 * - 步骤数据与组件分离，改文案不用碰 JSX。
 */
import type { ISODate } from './types'

export interface TourStep {
  id: string
  title: string
  body: string
  /** public/onboarding/ 下的文件名，由 scripts/onboarding-shots.mjs 生成 */
  image?: string
  /** 没有合适截图时用一个图标收尾，避免为了配图硬截一张看不懂的图 */
  glyph?: 'utensils'
}

/** 桌面断点：与 CSS 里三栏折叠的阈值保持一致 */
export const DESKTOP_MIN_WIDTH = 900

export const TOUR_DESKTOP: TourStep[] = [
  {
    id: 'result',
    title: '你会看到这样的提示',
    body: '红色「避免」是优先级最高的，黄色「注意」调整时间就能避开。工具做的事，就是把「这顿饭 × 这种药」算成一张卡。',
    image: '04-finding.png',
  },
  {
    id: 'add-drug',
    title: '先加一种药',
    body: '点顶部「用药」，直接搜药盒上的名字——感冒灵、芬必得、优甲乐都认得。填上服用时间就行。',
    image: '01-nav.png',
  },
  {
    id: 'log-meal',
    title: '再记今天吃了什么',
    body: '回到「今日」，在这里加餐次和食物。份量选「半碗」「一把」就够，不用称重。',
    image: '03-timeline.png',
  },
  {
    id: 'evidence',
    title: '点开卡片能看到依据',
    body: '机制、这一餐算了什么、怎么做、出处原文都在抽屉里。评分可以逐项复算，不是一句「不能吃」。',
    image: '05-drawer.png',
  },
  {
    id: 'manage',
    title: '以后在「用药」页管理',
    body: '改剂量、加时间、删药都在那。想再看一遍引导，页脚有「重看引导」。',
    image: '02-medlist.png',
  },
]

export const TOUR_MOBILE: TourStep[] = [
  {
    id: 'mobile-bar',
    title: '底部这条能直达冲突',
    body: '手机上内容是单栏排列，冲突区在很下面。点「看冲突」直接跳过去，「加一餐」立刻开始记录。',
    image: 'm1-mobilebar.png',
  },
  {
    id: 'mobile-drug',
    title: '药在「用药」页加',
    body: '点底部「用药」，在搜索框里输药盒上的名字，比记通用名容易。',
    image: 'm3-search.png',
  },
  {
    id: 'mobile-meal',
    title: '记饭就在「加一餐」',
    body: '点底部「加一餐」，选食物、挑份量，记完回来看冲突。数据只存在这台手机，不上传。',
    glyph: 'utensils',
  },
]

export function stepsFor(isDesktop: boolean): TourStep[] {
  return isDesktop ? TOUR_DESKTOP : TOUR_MOBILE
}

/**
 * 是否该弹引导。
 *
 * 四个条件缺一不可：
 * - 从未看过（seenAt 为 null）。不能用「没有用药记录」判断，否则清空数据后会反复弹。
 * - 在今日页。从 #/week 深链接进来时弹，会和页面内容抢注意力。
 * - 没有别的浮层开着（抽屉 / 选择器 / 快速添加）。
 * - 本次会话还没尝试过，避免关掉后立即又弹。
 */
export function shouldShowTour(input: {
  seenAt: ISODate | string | null
  route: string
  overlayOpen: boolean
  attempted: boolean
}): boolean {
  return (
    !input.attempted &&
    input.seenAt === null &&
    input.route === 'today' &&
    !input.overlayOpen
  )
}

/**
 * 持久化迁移：把 v1 的旧数据升级到 v2。
 *
 * 关键决定：老用户视为「已完成」。他们已经在用这个界面，突然被教程打断是负体验；
 * 只有从未见过的新访客才值得被引导。
 */
export function migratePersisted(
  persisted: unknown,
  version: number,
): Record<string, unknown> {
  const next: Record<string, unknown> = { ...(persisted as Record<string, unknown>) }
  if (version < 2) {
    next.onboarding = { seenAt: new Date().toISOString(), outcome: 'done' }
  }
  return next
}
