import { describe, expect, it } from 'vitest'
import { DRUGS, DRUG_BY_ID } from '../src/data/drugs'
import { RULES } from '../src/data/rules'

/**
 * 数据一致性：规则改了等级，药物卡与来源叙述必须同步。
 * 上一次就是「规则降为记录、药物卡仍写血药浓度升高」，同一个页面出现两套说法。
 */
describe('规则与药物卡口径一致', () => {
  it('西柚类规则降为记录时，药物卡不得仍断言「血药浓度升高」', () => {
    const grapefruitRules = RULES.filter((r) => r.topic.includes('西柚') && r.severity === 1)
    expect(grapefruitRules.length).toBeGreaterThan(0)

    for (const rule of grapefruitRules) {
      const drug = DRUG_BY_ID[rule.drugId]
      expect(drug).toBeTruthy()
      const narrative = [drug.notes, ...drug.sources.map((s) => s.detail)].join('\n')
      // 「血药浓度上升 / 升高」「可增加血药浓度」这类断言与 1 级证据不相容
      expect(narrative).not.toMatch(/血药浓度(上升|升高)|升高血药浓度|可增加本品血药浓度/)
    }
  })

  it('氨氯地平药物卡写明了说明书分歧，而不是单边结论', () => {
    const drug = DRUG_BY_ID.amlodipine
    expect(drug.notes).toContain('无显著变化')
    expect(drug.notes).toContain('SmPC')
    const titles = drug.sources.map((s) => s.title).join(' ')
    expect(titles).toMatch(/FDA|SmPC/)
  })

  it('有 Tmax 的药物必须同时有半衰期，否则 PK 审计会静默跳过', () => {
    for (const drug of DRUGS) {
      if (drug.tmaxHours !== undefined) {
        expect(drug.halfLifeHours, `${drug.id} 缺 halfLifeHours`).toBeGreaterThan(0)
      }
    }
  })
})
