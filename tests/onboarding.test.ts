import { describe, expect, it } from 'vitest'
import {
  TOUR_DESKTOP,
  TOUR_MOBILE,
  migratePersisted,
  shouldShowTour,
  stepsFor,
} from '../src/lib/onboarding'

describe('首次启动引导', () => {
  it('新访客在今日页会弹出', () => {
    expect(
      shouldShowTour({ seenAt: null, route: 'today', overlayOpen: false, attempted: false }),
    ).toBe(true)
  })

  it('看过或跳过之后不再弹', () => {
    expect(
      shouldShowTour({
        seenAt: '2026-12-05T08:00:00.000Z',
        route: 'today',
        overlayOpen: false,
        attempted: false,
      }),
    ).toBe(false)
  })

  it('不在今日页、有浮层、或本次已尝试过时不弹', () => {
    const base = { seenAt: null, route: 'today', overlayOpen: false, attempted: false }
    expect(shouldShowTour({ ...base, route: 'week' })).toBe(false)
    expect(shouldShowTour({ ...base, route: 'meds' })).toBe(false)
    expect(shouldShowTour({ ...base, overlayOpen: true })).toBe(false)
    expect(shouldShowTour({ ...base, attempted: true })).toBe(false)
  })

  it('v1 数据迁移后视为已看过，且不丢原有字段', () => {
    const v1 = {
      regimens: [{ id: 'r1', drugId: 'warfarin', doseMg: 3, times: ['08:00'] }],
      days: { '2026-12-04': [] },
      isDemo: true,
    }
    const next = migratePersisted(v1, 1) as Record<string, unknown>
    expect(next.regimens).toEqual(v1.regimens)
    expect(next.days).toEqual(v1.days)
    expect(next.isDemo).toBe(true)
    const onboarding = next.onboarding as { seenAt: string; outcome: string }
    expect(onboarding.seenAt).toBeTruthy()
    expect(onboarding.outcome).toBe('done')
  })

  it('已经是 v2 的数据不会被改写', () => {
    const v2 = {
      regimens: [],
      days: {},
      isDemo: false,
      onboarding: { seenAt: '2026-12-01T00:00:00.000Z', outcome: 'skipped' },
    }
    expect(migratePersisted(v2, 2)).toEqual(v2)
  })

  it('桌面 5 步、移动 3 步，每一步都有图或图标', () => {
    expect(TOUR_DESKTOP).toHaveLength(5)
    expect(TOUR_MOBILE).toHaveLength(3)
    expect(stepsFor(true)).toBe(TOUR_DESKTOP)
    expect(stepsFor(false)).toBe(TOUR_MOBILE)
    for (const step of [...TOUR_DESKTOP, ...TOUR_MOBILE]) {
      expect(Boolean(step.image || step.glyph), `${step.id} 没有配图或图标`).toBe(true)
      expect(step.title.length).toBeGreaterThan(2)
      expect(step.body.length).toBeGreaterThan(10)
    }
  })

  it('步骤 id 不重复', () => {
    const ids = [...TOUR_DESKTOP, ...TOUR_MOBILE].map((s) => s.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
})
