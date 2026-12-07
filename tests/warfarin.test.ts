import { describe, expect, it } from 'vitest'
import { compareWithCurrent, dailyDoseOf, iwpcDose, type WarfarinInput } from '../src/lib/warfarin'

const base: WarfarinInput = {
  ageYears: 65,
  heightCm: 170,
  weightKg: 70,
  vkorc1: 'GG',
  cyp2c9: '*1/*1',
  race: 'asian',
  enzymeInducer: false,
  amiodarone: false,
}

describe('IWPC：公式复算', () => {
  it('基准病例：65 岁 / 170cm / 70kg / VKORC1 G/G / CYP2C9 *1*1 / 亚洲', () => {
    const dose = iwpcDose(base)
    expect(dose).not.toBeNull()
    // √周剂量 = 6.1711 → 38.08 mg/周 → 5.44 mg/日
    expect(dose!.root).toBeCloseTo(6.1711, 3)
    expect(dose!.weeklyMg).toBeCloseTo(38.08, 1)
    expect(dose!.dailyMg).toBeCloseTo(5.44, 2)
  })

  it('VKORC1 A/A 需要的剂量低于 G/G', () => {
    const gg = iwpcDose(base)!
    const aa = iwpcDose({ ...base, vkorc1: 'AA' })!
    expect(aa.weeklyMg).toBeLessThan(gg.weeklyMg)
    expect(aa.dailyMg).toBeCloseTo(2.86, 1)
  })

  it('CYP2C9 *3/*3 需要的剂量最低', () => {
    const normal = iwpcDose(base)!
    const slow = iwpcDose({ ...base, cyp2c9: '*3/*3' })!
    expect(slow.weeklyMg).toBeLessThan(normal.weeklyMg)
    expect(slow.dailyMg).toBeLessThan(2.5)
  })

  it('年龄增长、体重下降 → 剂量下降', () => {
    const older = iwpcDose({ ...base, ageYears: 85 })!
    const lighter = iwpcDose({ ...base, weightKg: 50 })!
    expect(older.weeklyMg).toBeLessThan(iwpcDose(base)!.weeklyMg)
    expect(lighter.weeklyMg).toBeLessThan(iwpcDose(base)!.weeklyMg)
  })

  it('合用胺碘酮降低剂量，合用酶诱导剂升高剂量', () => {
    const plain = iwpcDose(base)!
    const amio = iwpcDose({ ...base, amiodarone: true })!
    const inducer = iwpcDose({ ...base, enzymeInducer: true })!
    expect(amio.weeklyMg).toBeLessThan(plain.weeklyMg)
    expect(inducer.weeklyMg).toBeGreaterThan(plain.weeklyMg)
  })

  it('非法输入返回 null', () => {
    expect(iwpcDose({ ...base, ageYears: 0 })).toBeNull()
    expect(iwpcDose({ ...base, weightKg: -1 })).toBeNull()
    expect(iwpcDose({ ...base, heightCm: 400 })).toBeNull()
  })
})

describe('IWPC：与当前方案比对', () => {
  it('当前剂量高于预测时返回正百分比', () => {
    const dose = iwpcDose(base)!
    const diff = compareWithCurrent(dose, 7.5)
    expect(diff).toBeCloseTo(((7.5 - dose.dailyMg) / dose.dailyMg) * 100, 5)
    expect(diff as number).toBeGreaterThan(0)
  })

  it('非法当前剂量返回 null', () => {
    const dose = iwpcDose(base)!
    expect(compareWithCurrent(dose, 0)).toBeNull()
  })
})

describe('IWPC：日总量换算', () => {
  it('每日两次时按单次 × 2 计算', () => {
    expect(dailyDoseOf({ doseMg: 3, times: ['08:00', '20:00'] })).toBe(6)
  })

  it('每日一次时就是单次剂量', () => {
    expect(dailyDoseOf({ doseMg: 2.5, times: ['08:00'] })).toBe(2.5)
  })

  it('没有时间记录时按一次兜底，不返回 0', () => {
    expect(dailyDoseOf({ doseMg: 3, times: [] })).toBe(3)
  })
})
