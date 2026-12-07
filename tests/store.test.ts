import { beforeEach, describe, expect, it } from 'vitest'
import { useStore } from '../src/lib/store'

const state = () => useStore.getState()

describe('store：用药方案', () => {
  beforeEach(() => state().reset())

  it('新增药物后只有一条记录', () => {
    state().addRegimen('warfarin', 3, ['08:00'])
    expect(state().regimens).toHaveLength(1)
    expect(state().regimens[0]).toMatchObject({ drugId: 'warfarin', doseMg: 3, times: ['08:00'] })
  })

  it('同一药物再次添加时更新剂量而非重复', () => {
    state().addRegimen('warfarin', 3, ['08:00'])
    state().addRegimen('warfarin', 5, ['09:00'])
    expect(state().regimens).toHaveLength(1)
    expect(state().regimens[0].doseMg).toBe(5)
    // 时间做并集：同一成分的不同服用时间都保留
    expect(state().regimens[0].times).toEqual(['08:00', '09:00'])
  })

  it('商品药展开成多条成分记录，并标注来源', () => {
    const n = state().addProductRegimens('ganmaoling', '20:00')
    expect(n).toBeGreaterThan(0)
    expect(state().regimens).toHaveLength(n)
    expect(state().regimens.every((r) => r.viaProductId === 'ganmaoling')).toBe(true)
  })

  it('移除商品药会带走它带入的全部成分', () => {
    state().addProductRegimens('ganmaoling', '20:00')
    state().removeProductRegimens('ganmaoling')
    expect(state().regimens).toHaveLength(0)
  })

  it('删除单条用药', () => {
    state().addRegimen('metformin', 500, ['08:00'])
    const id = state().regimens[0].id
    state().removeRegimen(id)
    expect(state().regimens).toHaveLength(0)
  })
})

describe('store：餐次与食物', () => {
  beforeEach(() => state().reset())

  it('加餐次返回 id，删除后消失', () => {
    const mealId = state().addMeal('breakfast')
    expect(mealId).toBeTruthy()
    expect(state().days[state().activeDate]).toHaveLength(1)
    state().removeMeal(mealId as string)
    expect(state().days[state().activeDate]).toHaveLength(0)
  })

  it('同一食物重复添加会累加克数', () => {
    const mealId = state().addMeal('lunch') as string
    state().addFood(mealId, 'spinach', 100)
    state().addFood(mealId, 'spinach', 50)
    const meal = state().days[state().activeDate].find((m) => m.id === mealId)!
    expect(meal.items).toHaveLength(1)
    expect(meal.items[0].grams).toBe(150)
  })

  it('克数被钳制在 1–2000', () => {
    const mealId = state().addMeal('dinner') as string
    state().addFood(mealId, 'rice', 100)
    const uid = state().days[state().activeDate].find((m) => m.id === mealId)!.items[0].uid
    state().setFoodGrams(mealId, uid, 99999)
    expect(state().days[state().activeDate][0].items[0].grams).toBe(2000)
    state().setFoodGrams(mealId, uid, -20)
    expect(state().days[state().activeDate][0].items[0].grams).toBe(1)
  })
})

describe('store：示例与重置', () => {
  beforeEach(() => state().reset())

  it('载入感冒场景会写入用药并标记示例', () => {
    state().loadExample('cold')
    expect(state().isDemo).toBe(true)
    expect(state().regimens.length).toBeGreaterThan(0)
  })

  it('reset 清空数据并重置引导状态', () => {
    state().addRegimen('warfarin', 3, ['08:00'])
    state().finishOnboarding('skipped')
    state().reset()
    expect(state().regimens).toHaveLength(0)
    expect(state().isDemo).toBe(false)
    expect(state().onboarding.seenAt).toBeNull()
  })

  it('完成引导后记录时间与结束方式', () => {
    state().finishOnboarding('done')
    expect(state().onboarding.seenAt).toBeTruthy()
    expect(state().onboarding.outcome).toBe('done')
  })
})

describe('store：导入导出', () => {
  beforeEach(() => state().reset())

  it('导出的 JSON 可解析且包含 regimens 与 days', () => {
    state().addRegimen('warfarin', 3, ['08:00'])
    const text = state().exportSnapshot()
    const data = JSON.parse(text)
    expect(data.format).toBe('codose-backup')
    expect(Array.isArray(data.regimens)).toBe(true)
    expect(data.regimens[0].drugId).toBe('warfarin')
    expect(typeof data.days).toBe('object')
  })

  it('导入后恢复用药与餐次', () => {
    state().addRegimen('metformin', 500, ['08:00'])
    const text = state().exportSnapshot()
    state().reset()
    const result = state().importSnapshot(text)
    expect(result.ok).toBe(true)
    expect(state().regimens).toHaveLength(1)
    expect(state().regimens[0].drugId).toBe('metformin')
  })

  it('非法 JSON 与缺字段都会返回错误而不是抛异常', () => {
    expect(state().importSnapshot('not json').ok).toBe(false)
    expect(state().importSnapshot('{"regimens":[]}').ok).toBe(false)
  })
})
