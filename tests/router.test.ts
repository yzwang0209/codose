import { describe, expect, it } from 'vitest'
import { isRouteHash, parseHash } from '../src/lib/router'

describe('router：hash 解析', () => {
  it('空 hash 落到今日页', () => {
    expect(parseHash('')).toBe('today')
    expect(parseHash('#/')).toBe('today')
  })

  it('四个页面互相独立', () => {
    expect(parseHash('#/meds')).toBe('meds')
    expect(parseHash('#/week')).toBe('week')
    expect(parseHash('#/about')).toBe('about')
  })

  it('带查询参数仍然识别', () => {
    expect(parseHash('#/week?nutrient=potassium')).toBe('week')
  })

  it('未知路径回落到今日页', () => {
    expect(parseHash('#/unknown')).toBe('today')
    expect(parseHash('#/meds/extra')).toBe('today')
  })
})

describe('router：页内锚点不当作路由', () => {
  it('关于页的 #rules 不触发路由切换', () => {
    expect(isRouteHash('#rules')).toBe(false)
    expect(isRouteHash('#models')).toBe(false)
  })

  it('真正的路由 hash 会触发', () => {
    expect(isRouteHash('#/')).toBe(true)
    expect(isRouteHash('#/about')).toBe(true)
    expect(isRouteHash('')).toBe(true)
  })
})
