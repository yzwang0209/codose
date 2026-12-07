import { describe, expect, it } from 'vitest'
import { normalize, searchMeds } from '../src/lib/search'
import { PRODUCTS, productDrugIds, productsContaining } from '../src/data/products'

describe('商品识别层', () => {
  it('归一化忽略空格、全半角与标点', () => {
    expect(normalize(' ９９９ 感冒灵 ')).toBe('999感冒灵'.replace(/\s/g, ''))
    expect(normalize('芬必得·缓释胶囊')).toBe('芬必得缓释胶囊')
  })

  it('搜商品名能命中商品，而不是零结果', () => {
    for (const q of ['感冒灵', '999 感冒灵', '三九感冒灵']) {
      const hits = searchMeds(q)
      expect(hits.some((h) => h.kind === 'product' && h.product.id === 'ganmaoling'), q).toBe(true)
    }
  })

  it('搜商品俗称能命中', () => {
    expect(searchMeds('康泰克').some((h) => h.kind === 'product' && h.product.id === 'xinkangtaike')).toBe(true)
    expect(searchMeds('芬必得').some((h) => h.kind === 'product' && h.product.id === 'fenbid')).toBe(true)
  })

  it('多打或少打剂型后缀仍能命中', () => {
    expect(searchMeds('布洛芬片').some((h) => h.kind === 'drug' && h.drug.id === 'ibuprofen')).toBe(true)
    expect(searchMeds('芬必得缓释胶囊').some((h) => h.kind === 'product')).toBe(true)
  })

  it('搜成分名命中药物本体', () => {
    const hits = searchMeds('对乙酰氨基酚')
    expect(hits[0]?.kind).toBe('drug')
    if (hits[0]?.kind === 'drug') expect(hits[0].drug.id).toBe('paracetamol')
  })

  it('空查询不猜，直接返回空', () => {
    expect(searchMeds('')).toHaveLength(0)
    expect(searchMeds('   ')).toHaveLength(0)
  })

  it('查无此药时返回空，不硬凑结果', () => {
    expect(searchMeds('阿司匹林肠溶片XYZ不存在')).toHaveLength(0)
  })

  it('成分 → 常见药的反向索引成立', () => {
    const list = productsContaining('paracetamol')
    expect(list.length).toBeGreaterThanOrEqual(5)
    expect(list.map((p) => p.id)).toContain('ganmaoling')
    // 反向索引里每一项都必须真的含这个成分
    for (const p of list) {
      expect(productDrugIds(p)).toContain('paracetamol')
    }
  })

  it('商品展开时成分去重，未收录成分不计入', () => {
    const p = PRODUCTS.find((x) => x.id === 'ganmaoling')!
    const ids = productDrugIds(p)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('paracetamol')
    // 氯苯那敏、人工牛黄不是 drug，不应出现在展开结果里
    expect(ids).not.toContain('chlorpheniramine')
  })
})
