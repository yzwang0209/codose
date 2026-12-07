import type { LucideIcon } from 'lucide-react'
import {
  Ban,
  Bean,
  BookOpen,
  Carrot,
  Citrus,
  Coffee,
  Egg,
  FileText,
  FlaskConical,
  Info,
  Leaf,
  Milk,
  Soup,
  Sprout,
  TriangleAlert,
  Users,
  Waves,
  Wheat,
} from 'lucide-react'
import type { Evidence, FoodGroup, Level } from '../lib/types'

/** 食物分组 → 线性图标，保证选择器里一眼能分辨 */
export const GROUP_ICON: Record<FoodGroup, LucideIcon> = {
  叶菜: Leaf,
  谷薯: Wheat,
  根茎: Carrot,
  豆制品: Bean,
  菌菇: Sprout,
  发酵: FlaskConical,
  乳制品: Milk,
  肉蛋: Egg,
  海藻: Waves,
  水果: Citrus,
  饮品: Coffee,
  调味: Soup,
}

export const LEVEL_ICON: Record<Level, LucideIcon> = {
  avoid: Ban,
  caution: TriangleAlert,
  record: Info,
}

export const EVIDENCE_ICON: Record<Evidence, LucideIcon> = {
  label: FileText,
  literature: BookOpen,
  consensus: Users,
}

export function GroupGlyph({
  group,
  size = 17,
  strokeWidth = 1.6,
}: {
  group: FoodGroup
  size?: number
  strokeWidth?: number
}) {
  const Icon = GROUP_ICON[group] ?? Leaf
  return <Icon size={size} strokeWidth={strokeWidth} aria-hidden />
}

export function LevelGlyph({ level, size = 14 }: { level: Level; size?: number }) {
  const Icon = LEVEL_ICON[level]
  return <Icon size={size} strokeWidth={2} aria-hidden />
}
