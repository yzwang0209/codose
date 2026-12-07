/**
 * 商品药库：25 个中国家庭药箱里的常见制剂。
 *
 * 这一层的职责只有一个：**把药盒上的名字翻译成成分**。
 * 它不参与风险计算，只负责让「感冒灵」「芬必得」「络活喜」这类
 * 用户唯一记得的名字能被搜到，并展开成一条条可评估的用药记录。
 *
 * 原则
 * - 只收「用户可能拿错或认不出」的制剂，不求穷举；
 * - 成分里未收录的（氯苯那敏、伪麻黄碱、人工牛黄等）走 other 分支如实标注，
 *   不假装它不存在；
 * - 含酒精的制剂用 flags 标出，它不属于任何单一成分，却常常是真正的风险源。
 */
import type { Product } from '../lib/types'

export const PRODUCTS: Product[] = [
  {
    id: 'ganmaoling',
    name: '感冒灵颗粒',
    aliases: ['999 感冒灵', '999感冒灵', '三九感冒灵', '感冒灵'],
    form: '颗粒剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 200 },
      { kind: 'other', name: '咖啡因', note: '4mg，未单列药物' },
      { kind: 'other', name: '马来酸氯苯那敏', note: '4mg，抗组胺，未收录' },
      { kind: 'other', name: '人工牛黄', note: '未收录' },
    ],
    note: '含对乙酰氨基酚。很多人把它当「中成药」而不计入退烧药总量。',
    source: '999 感冒灵颗粒说明书（2020 修订）',
  },
  {
    id: 'tylenol',
    name: '泰诺林',
    aliases: ['泰诺林', '必理通', '扑热息痛片', 'Tylenol'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'paracetamol', doseMg: 500 }],
    source: '泰诺林（对乙酰氨基酚缓释片）说明书',
  },
  {
    id: 'talen',
    name: '泰诺（酚麻美敏片）',
    aliases: ['泰诺感冒片', '酚麻美敏', '泰诺'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 325 },
      { kind: 'other', name: '盐酸伪麻黄碱', note: '30mg，未收录' },
      { kind: 'other', name: '氢溴酸右美沙芬', note: '15mg，未收录' },
      { kind: 'other', name: '马来酸氯苯那敏', note: '2mg，未收录' },
    ],
    source: '泰诺酚麻美敏片说明书',
  },
  {
    id: 'baijiahei',
    name: '白加黑（氨酚伪麻美芬片）',
    aliases: ['白加黑', '氨酚伪麻美芬'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 325 },
      { kind: 'other', name: '盐酸伪麻黄碱', note: '30mg，未收录' },
      { kind: 'other', name: '氢溴酸右美沙芬', note: '15mg，未收录' },
    ],
    source: '白加黑氨酚伪麻美芬片说明书',
  },
  {
    id: 'bai-funing',
    name: '日夜百服咛',
    aliases: ['百服咛', '日夜百服宁', '百服宁'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 500 },
      { kind: 'other', name: '盐酸伪麻黄碱', note: '30mg，未收录' },
      { kind: 'other', name: '氢溴酸右美沙芬', note: '15mg，未收录' },
      { kind: 'other', name: '马来酸氯苯那敏', note: '2mg，未收录' },
    ],
    source: '日夜百服咛说明书',
  },
  {
    id: 'xinkangtaike',
    name: '新康泰克',
    aliases: ['康泰克', '复方盐酸伪麻黄碱缓释胶囊'],
    form: '胶囊',
    ingredients: [
      { kind: 'other', name: '盐酸伪麻黄碱', note: '90mg，未收录' },
      { kind: 'other', name: '马来酸氯苯那敏', note: '4mg，未收录' },
    ],
    note: '不含对乙酰氨基酚——退烧止痛需要另外吃，别以为吃了它就够了。',
    source: '新康泰克复方盐酸伪麻黄碱缓释胶囊说明书',
  },
  {
    id: 'gankang',
    name: '复方氨酚烷胺片（感康）',
    aliases: ['感康', '快克', '复方氨酚烷胺'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 250 },
      { kind: 'other', name: '盐酸金刚烷胺', note: '100mg，未收录' },
      { kind: 'other', name: '人工牛黄', note: '10mg，未收录' },
      { kind: 'other', name: '咖啡因', note: '15mg，未收录' },
      { kind: 'other', name: '马来酸氯苯那敏', note: '2mg，未收录' },
    ],
    source: '复方氨酚烷胺片说明书',
  },
  {
    id: 'sanlitong',
    name: '散利痛（复方对乙酰氨基酚片）',
    aliases: ['散利痛', '复方对乙酰氨基酚'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 250 },
      { kind: 'drug', drugId: 'aspirin', doseMg: 250 },
      { kind: 'other', name: '咖啡因', note: '50mg，未收录' },
    ],
    note: '同时对乙酰氨基酚和阿司匹林两条规则都成立，是成分叠加最典型的例子。',
    source: '散利痛复方对乙酰氨基酚片说明书',
  },
  {
    id: 'weicuyinqiao',
    name: '维 C 银翘片',
    aliases: ['维C银翘片', '银翘片'],
    form: '片剂',
    ingredients: [
      { kind: 'drug', drugId: 'paracetamol', doseMg: 105 },
      { kind: 'other', name: '维生素 C', note: '49.5mg，未收录' },
      { kind: 'other', name: '金银花、连翘等', note: '中药浸膏，未收录' },
    ],
    note: '名字像中成药，实际含对乙酰氨基酚。和感冒灵同服会造成叠加。',
    source: '维 C 银翘片说明书',
  },
  {
    id: 'fenbid',
    name: '芬必得（布洛芬缓释胶囊）',
    aliases: ['芬必得', '芬必得缓释胶囊', 'Fenbid'],
    form: '胶囊',
    ingredients: [{ kind: 'drug', drugId: 'ibuprofen', doseMg: 300 }],
    source: '芬必得布洛芬缓释胶囊说明书',
  },
  {
    id: 'meilin',
    name: '美林（布洛芬混悬液）',
    aliases: ['美林', '布洛芬混悬液'],
    form: '糖浆',
    ingredients: [{ kind: 'drug', drugId: 'ibuprofen', doseMg: 100 }],
    note: '儿童剂型，按体重给药；成人不要按「瓶」估量。',
    source: '美林布洛芬混悬液说明书',
  },
  {
    id: 'huoxiang-zhengqi-shui',
    name: '藿香正气水',
    aliases: ['藿香正气水', '藿香正气'],
    form: '口服液',
    ingredients: [
      { kind: 'other', name: '苍术、陈皮、厚朴等', note: '中药浸膏，未收录' },
      { kind: 'other', name: '乙醇', note: '含酒精 40%–50%' },
    ],
    flags: ['含酒精'],
    note: '含酒精 40%–50%，一支 10ml 约相当于 4g 酒精。与头孢类、甲硝唑同服可致双硫仑样反应——这是最容易被忽略的一条。',
    source: '藿香正气水说明书（含乙醇量标示）',
  },
  {
    id: 'shidishui',
    name: '十滴水',
    aliases: ['十滴水'],
    form: '口服液',
    ingredients: [
      { kind: 'other', name: '樟脑、桉油、大黄等', note: '未收录' },
      { kind: 'other', name: '乙醇', note: '含酒精' },
    ],
    flags: ['含酒精'],
    note: '含酒精，与头孢类、甲硝唑同服有双硫仑样反应风险。',
    source: '十滴水说明书',
  },
  {
    id: 'fufang-gancao-pian',
    name: '复方甘草片',
    aliases: ['复方甘草片', '甘草片'],
    form: '片剂',
    ingredients: [
      { kind: 'other', name: '甘草浸膏粉', note: '112.5mg，未收录' },
      { kind: 'other', name: '阿片粉', note: '4mg，未收录' },
      { kind: 'other', name: '樟脑、八角茴香油', note: '未收录' },
    ],
    note: '甘草酸可引起假性醛固酮增多症，导致低钾；与利尿剂、地高辛同用需留意。',
    source: '复方甘草片说明书',
  },
  {
    id: 'niuhuang-jiedu-pian',
    name: '牛黄解毒片',
    aliases: ['牛黄解毒片', '牛黄解毒丸'],
    form: '片剂',
    ingredients: [
      { kind: 'other', name: '人工牛黄', note: '未收录' },
      { kind: 'other', name: '雄黄（含砷）', note: '未收录' },
      { kind: 'other', name: '大黄、黄芩等', note: '未收录' },
    ],
    note: '仅作识别。含雄黄（硫化砷），不宜长期服用；无可靠的食物交互规则。',
    source: '牛黄解毒片说明书',
  },
  {
    id: 'bayer-aspirin',
    name: '拜阿司匹林（肠溶片）',
    aliases: ['拜阿司匹林', '拜阿司匹灵', '阿司匹林肠溶片'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'aspirin', doseMg: 100 }],
    note: '小剂量用于抗血小板，与「止痛用的阿司匹林」剂量差一个数量级。',
    source: '拜阿司匹林肠溶片说明书',
  },
  {
    id: 'luohuoxi',
    name: '络活喜（苯磺酸氨氯地平片）',
    aliases: ['络活喜', '氨氯地平片', 'Norvasc'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'amlodipine', doseMg: 5 }],
    source: '络活喜苯磺酸氨氯地平片说明书',
  },
  {
    id: 'metronidazole-tablet',
    name: '甲硝唑片',
    aliases: ['灭滴灵片', '甲硝唑'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'metronidazole', doseMg: 200 }],
    note: '牙痛、牙周炎常开这个药。用药期间及停药后 3 天内不能碰酒。',
    source: '甲硝唑片说明书',
  },
  {
    id: 'xilixin',
    name: '西力欣（头孢呋辛酯片）',
    aliases: ['西力欣', '头孢呋辛酯', 'Zinnat'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'cefuroxime', doseMg: 250 }],
    note: '「头孢配酒，说走就走」说的就是它这一类。',
    source: '西力欣头孢呋辛酯片说明书',
  },
  {
    id: 'adalat-gits',
    name: '拜新同（硝苯地平控释片）',
    aliases: ['拜新同', '硝苯地平控释片', 'Adalat GITS'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'nifedipine', doseMg: 30 }],
    note: '硝苯地平控释片，一天一次。整片吞服，不能掰开或嚼碎。',
    source: '拜新同（硝苯地平控释片）说明书',
  },
  {
    id: 'nifedipine-ir',
    name: '心痛定（硝苯地平片）',
    aliases: ['心痛定', '硝苯地平片'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'nifedipine', doseMg: 10 }],
    note: '速释片，作用来得快去得也快。舌下含服已被指南不推荐用于降压急救。',
    source: '硝苯地平片说明书',
  },
  {
    id: 'isoptin',
    name: '异搏定（盐酸维拉帕米片）',
    aliases: ['异搏定', '维拉帕米片', 'Isoptin'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'verapamil', doseMg: 40 }],
    note: '控制心率与心律的药，不能与β受体阻滞剂自行叠加。',
    source: '异搏定（盐酸维拉帕米片）说明书',
  },
  {
    id: 'daonil',
    name: '优降糖（格列本脲片）',
    aliases: ['优降糖', '格列本脲片', 'Daonil'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'glyburide', doseMg: 2.5 }],
    note: '降糖作用强，低血糖风险在磺脲类里偏高，老年人尤需注意。',
    source: '优降糖（格列本脲片）说明书',
  },
  {
    id: 'amaryl',
    name: '亚莫利（格列美脲片）',
    aliases: ['亚莫利', '格列美脲片', 'Amaryl'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'glimepiride', doseMg: 2 }],
    note: '一天一次，通常早餐前服。服药期间饮酒会让血糖变得难以预测。',
    source: '亚莫利（格列美脲片）说明书',
  },
  {
    id: 'wansuping',
    name: '万苏平（格列美脲片）',
    aliases: ['万苏平', '格列美脲'],
    form: '片剂',
    ingredients: [{ kind: 'drug', drugId: 'glimepiride', doseMg: 2 }],
    source: '万苏平（格列美脲片）说明书',
  },
]

export const PRODUCT_BY_ID: Record<string, Product> = Object.fromEntries(
  PRODUCTS.map((p) => [p.id, p]),
)

export function productName(id: string | undefined): string | undefined {
  return id ? PRODUCT_BY_ID[id]?.name : undefined
}

/** 某个成分被哪些常见商品药含有——用于「成分 → 常见药」的反向索引 */
export function productsContaining(drugId: string): Product[] {
  return PRODUCTS.filter((p) =>
    p.ingredients.some((i) => i.kind === 'drug' && i.drugId === drugId),
  )
}

/** 商品里已收录的成分 drugId（去重），用于展开成 regimen */
export function productDrugIds(product: Product): string[] {
  const ids = product.ingredients
    .filter((i): i is Extract<typeof i, { kind: 'drug' }> => i.kind === 'drug')
    .map((i) => i.drugId)
  return Array.from(new Set(ids))
}

/** 商品里未收录的成分，用于如实标注 */
export function productOtherIngredients(product: Product): { name: string; note?: string }[] {
  return product.ingredients
    .filter((i): i is Extract<typeof i, { kind: 'other' }> => i.kind === 'other')
    .map((i) => ({ name: i.name, note: i.note }))
}
