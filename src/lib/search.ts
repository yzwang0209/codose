/**
 * 统一的药品搜索。
 *
 * 为什么需要单独一层：用户手里是药盒，系统里存的是通用名。
 * 「芬必得 → 布洛芬」「感冒灵 → 对乙酰氨基酚」这一步翻译如果断了，
 * 后面所有规则都无从触发。所以搜索必须同时覆盖：
 *   1. 通用名与它的别名（drug.name / drug.aliases / drug.brand）
 *   2. 商品名与它的别名（product.name / product.aliases）
 *
 * 匹配是宽松的：忽略空格、标点、全半角差异，并允许用户多打或少打剂型后缀
 * （「感冒灵」「感冒灵颗粒」「999感冒灵」都应命中同一个商品）。
 */
import { DRUGS } from '../data/drugs'
import { PRODUCTS } from '../data/products'
import type { Drug, Product } from './types'

export type MedHit =
  | { kind: 'drug'; drug: Drug; score: number }
  | { kind: 'product'; product: Product; score: number }

/** 剂型后缀：用户多打时应当仍能命中 */
const FORM_SUFFIXES = [
  '缓释胶囊',
  '肠溶片',
  '混悬液',
  '缓释片',
  '口服液',
  '颗粒剂',
  '胶囊',
  '颗粒',
  '糖浆',
  '片剂',
  '片',
  '丸剂',
  '丸',
  '散剂',
  '散',
]

/** 全角转半角 + 去空白与常见分隔符 + 小写 */
export function normalize(s: string): string {
  return s
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/\u3000/g, '')
    .replace(/[\s·・\-_/\\（）()【】[\]]/g, '')
    .toLowerCase()
}

function stripForm(s: string): string {
  for (const suffix of FORM_SUFFIXES) {
    if (s.length > suffix.length && s.endsWith(suffix)) {
      return s.slice(0, -suffix.length)
    }
  }
  return s
}

/** 0 = 不匹配；分数越高越相关 */
function matchScore(haystack: string, needle: string): number {
  if (!haystack || !needle) return 0
  if (haystack === needle) return 100
  if (haystack.startsWith(needle)) return 90
  if (haystack.includes(needle)) return 80
  const stripped = stripForm(haystack)
  if (stripped !== haystack) {
    if (stripped === needle) return 70
    if (stripped.startsWith(needle)) return 65
    if (stripped.includes(needle)) return 60
  }
  return 0
}

/** brand 是自由文本（如「芬兰华法林 / Coumadin」），拆开当作额外别名 */
function splitBrand(brand: string | undefined): string[] {
  if (!brand) return []
  return brand
    .split(/[/、,，|]/)
    .map((s) => s.trim())
    .filter(Boolean)
}

function scoreDrug(drug: Drug, q: string): number {
  const candidates = [drug.name, ...(drug.aliases ?? []), ...splitBrand(drug.brand)]
  let best = 0
  for (const c of candidates) {
    best = Math.max(best, matchScore(normalize(c), q))
  }
  // 药理分类只在没有更精确命中时兜底，避免「他汀」类搜索把结果淹掉
  if (best === 0) {
    const cls = matchScore(normalize(drug.class), q)
    if (cls > 0) best = Math.min(cls, 40)
  }
  return best
}

function scoreProduct(product: Product, q: string): number {
  const candidates = [product.name, ...(product.aliases ?? [])]
  let best = 0
  for (const c of candidates) {
    best = Math.max(best, matchScore(normalize(c), q))
  }
  return best
}

/**
 * 搜索药品。返回按相关度排序的命中项，同名的药物与商品各自只出现一次。
 * 空查询返回空数组——不猜用户想找什么。
 */
export function searchMeds(query: string, limit = 8): MedHit[] {
  const q = normalize(query.trim())
  if (!q) return []

  /** 用户多打了剂型（「布洛芬片」）时，退一步用去掉后缀的形式再匹配一次 */
  const qLoose = stripForm(q)
  const variants = qLoose !== q ? [q, qLoose] : [q]
  const best = (fn: (needle: string) => number): number =>
    variants.reduce((acc, v) => Math.max(acc, fn(v)), 0)

  const hits: MedHit[] = []

  for (const drug of DRUGS) {
    const score = best((v) => scoreDrug(drug, v))
    if (score > 0) hits.push({ kind: 'drug', drug, score })
  }

  for (const product of PRODUCTS) {
    const score = best((v) => scoreProduct(product, v))
    if (score > 0) {
      // 商品名精确命中时压过同名成分，让用户先看到药盒上的名字
      hits.push({ kind: 'product', product, score: score + 2 })
    }
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    const an = a.kind === 'drug' ? a.drug.name : a.product.name
    const bn = b.kind === 'drug' ? b.drug.name : b.product.name
    return an.localeCompare(bn, 'zh-Hans-CN')
  })

  return hits.slice(0, limit)
}

/** 中文输入法下常有人只打拼音首字母，这里给一个轻量兜底（不做全拼） */
export function isLikelyEmpty(query: string): boolean {
  return query.trim().length > 0 && searchMeds(query, 1).length === 0
}
