import { describe, expect, it } from 'vitest'
import {
  absorptionRate,
  auditWindow,
  concentrationAt,
  eliminationRate,
  peakConcentration,
  steadyStateTroughRatio,
  timeToFraction,
} from '../src/lib/pk'

const warfarin = { halfLifeHours: 40, tmaxHours: 4 }
const ibuprofen = { halfLifeHours: 2, tmaxHours: 1.5 }

describe('PK：一室模型基本性质', () => {
  it('ke = ln2 / t½', () => {
    expect(eliminationRate(40)).toBeCloseTo(Math.LN2 / 40, 10)
    expect(eliminationRate(0)).toBeNaN()
  })

  it('由 Tmax 反解出的 ka 能复现 Tmax', () => {
    for (const p of [warfarin, ibuprofen]) {
      const ka = absorptionRate(p)
      const ke = eliminationRate(p.halfLifeHours)
      const tmax = Math.log(ka / ke) / (ka - ke)
      expect(tmax).toBeCloseTo(p.tmaxHours, 2)
      expect(ka).toBeGreaterThan(ke)
    }
  })

  it('给药瞬间浓度为 0，Tmax 处归一化为 1', () => {
    expect(concentrationAt(warfarin, 0)).toBe(0)
    expect(concentrationAt(warfarin, warfarin.tmaxHours)).toBeCloseTo(1, 6)
    expect(peakConcentration(warfarin)).toBeGreaterThan(0)
  })

  it('达峰后单调下降', () => {
    let prev = 1
    for (let h = warfarin.tmaxHours; h <= 96; h += 2) {
      const c = concentrationAt(warfarin, h)
      expect(c).toBeLessThanOrEqual(prev + 1e-9)
      prev = c
    }
    expect(concentrationAt(warfarin, 96)).toBeLessThan(0.25)
  })

  it('负时间与非法参数返回 0', () => {
    expect(concentrationAt(warfarin, -1)).toBe(0)
    expect(concentrationAt({ halfLifeHours: 0, tmaxHours: 1 }, 1)).toBe(0)
  })
})

describe('PK：时点与稳态', () => {
  it('浓度降至 20% 的时点接近 Tmax + 2.32·t½', () => {
    const t20 = timeToFraction(warfarin, 0.2)
    expect(t20).not.toBeNull()
    // 解析近似 t20 ≈ Tmax + ln5/ke = 96.8h；一室模型含吸收项，实际略长
    expect(t20 as number).toBeGreaterThan(95)
    expect(t20 as number).toBeLessThan(100)
  })

  it('短半衰期药物清除更快', () => {
    const a = timeToFraction(warfarin, 0.2) as number
    const b = timeToFraction(ibuprofen, 0.2) as number
    expect(b).toBeLessThan(a)
  })

  it('非法 fraction 返回 null', () => {
    expect(timeToFraction(warfarin, 0)).toBeNull()
    expect(timeToFraction(warfarin, 1)).toBeNull()
  })

  it('稳态谷峰比在 τ = t½ 时为 0.5', () => {
    expect(steadyStateTroughRatio(warfarin, 40)).toBeCloseTo(0.5, 6)
    expect(steadyStateTroughRatio(warfarin, 24)).toBeCloseTo(0.66, 2)
  })
})

describe('PK：窗口审计', () => {
  it('维 K 的 24h 窗口相对华法林 97h 的 t20 偏保守', () => {
    const audit = auditWindow(warfarin, 24)
    expect(audit.verdict).toBe('conservative')
    expect(audit.ratio as number).toBeLessThan(0.6)
  })

  it('短半衰期药物的 3h 窗口仍短于 t20，判为保守', () => {
    const audit = auditWindow(ibuprofen, 3)
    expect(audit.verdict).toBe('conservative')
  })

  it('窗口与 t20 同量级时判为 comparable', () => {
    const t20 = timeToFraction(ibuprofen, 0.2) as number
    expect(auditWindow(ibuprofen, t20).verdict).toBe('comparable')
  })

  it('窗口远长于药物清除时点会判为偏窄', () => {
    const audit = auditWindow({ halfLifeHours: 1, tmaxHours: 1 }, 24)
    expect(audit.verdict).toBe('tight')
  })
})
