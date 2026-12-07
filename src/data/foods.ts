/**
 * 食物库：67 项，每 100g 可食部。
 *
 * 构成
 * - 基础 55 项：中式日常食物；
 * - 另补 12 项（谷薯 6、菌菇 2、肉蛋 4）。主食每天必吃，缺了它用户记不全一餐饭，
 *   「按日聚合 → 趋势判断」的链路就会失真。主食的维生素 K 接近 0，
 *   但对钾、铁是日积月累的来源。
 *
 * 数据来源与口径
 * - 维生素 K（µg）、钾/钙/铁（mg）：USDA FoodData Central 与《中国食物成分表》第 6 版，
 *   逐项在 source 字段标注条目名；查不到的项目写 null，界面显示「未收录」。
 * - 酪胺（mg）：公开的食品酪胺测定文献（见 docs/sources.md），发酵类食品个体差异极大，
 *   表中取文献中位值，界面统一标注「区间波动大」。
 * - 咖啡因：以 100mL ≈ 100g 计。
 * - 酒精：g/100mL。
 *
 * 缺失一律 null，禁止用 0 代替。
 */
import type { Food, FoodGroup, FoodNutrients } from '../lib/types'

type Row = {
  /** vitaminK_ug */
  k?: number | null
  /** potassium_mg */
  K?: number | null
  /** calcium_mg */
  ca?: number | null
  /** iron_mg */
  fe?: number | null
  /** tyramine_mg */
  ty?: number | null
  /** caffeine_mg */
  caf?: number | null
  /** alcohol_g */
  alc?: number | null
  /** furanocoumarin */
  fc?: boolean
}

const nut = (r: Row): FoodNutrients => ({
  vitaminK_ug: r.k ?? null,
  potassium_mg: r.K ?? null,
  calcium_mg: r.ca ?? null,
  iron_mg: r.fe ?? null,
  tyramine_mg: r.ty ?? null,
  caffeine_mg: r.caf ?? null,
  alcohol_g: r.alc ?? null,
  furanocoumarin: r.fc ?? false,
})

const P = (label: string, grams: number) => ({ label, grams })

/** 发酵/腌制类酪胺：文献值波动大，统一备注 */
const TY_SRC = '公开酪胺测定表（发酵类波动大，见 docs/sources.md）'

const RAW: Food[] = [
  /* ---------------- 叶菜 10 ---------------- */
  {
    id: 'spinach',
    name: '菠菜',
    alias: ['赤根菜'],
    group: '叶菜',
    per100g: nut({ k: 483, K: 558, ca: 99, fe: 2.71 }),
    portion: [P('半碗（熟）', 100), P('一把', 150), P('一碗（熟）', 200)],
    source: 'USDA FDC · Spinach, raw',
  },
  {
    id: 'youmai',
    name: '油麦菜',
    group: '叶菜',
    per100g: nut({ k: 200, K: 260, ca: 70, fe: 1.2 }),
    portion: [P('半碗', 100), P('一把', 150)],
    source: 'USDA FDC · Lettuce, romaine（近似）＋《中国食物成分表》第 6 版',
  },
  {
    id: 'bokchoy',
    name: '小白菜',
    alias: ['青菜', '上海青'],
    group: '叶菜',
    per100g: nut({ k: 45.5, K: 252, ca: 105, fe: 0.8 }),
    portion: [P('半碗', 100), P('一碗', 200)],
    source: 'USDA FDC · Pak choi, raw',
  },
  {
    id: 'gailan',
    name: '芥蓝',
    group: '叶菜',
    per100g: nut({ k: 84, K: 261, ca: 105, fe: 0.9 }),
    portion: [P('半碗', 100), P('一盘', 200)],
    source: 'USDA FDC · Broccoli raab, raw（近似）＋《中国食物成分表》第 6 版',
  },
  {
    id: 'broccoli',
    name: '西兰花',
    group: '叶菜',
    per100g: nut({ k: 101.6, K: 316, ca: 47, fe: 0.73 }),
    portion: [P('半碗', 100), P('一碗', 200)],
    source: 'USDA FDC · Broccoli, raw',
  },
  {
    id: 'kale',
    name: '羽衣甘蓝',
    group: '叶菜',
    per100g: nut({ k: 389, K: 491, ca: 150, fe: 1.47 }),
    portion: [P('一小把', 50), P('半碗', 100)],
    source: 'USDA FDC · Kale, raw',
  },
  {
    id: 'lettuce',
    name: '生菜',
    group: '叶菜',
    per100g: nut({ k: 24.1, K: 141, ca: 18, fe: 0.41 }),
    portion: [P('几片', 50), P('半碗', 100)],
    source: 'USDA FDC · Lettuce, iceberg, raw',
  },
  {
    id: 'chives',
    name: '韭菜',
    group: '叶菜',
    per100g: nut({ k: 212.7, K: 296, ca: 92, fe: 1.6 }),
    portion: [P('一小把', 50), P('半碗', 100)],
    source: 'USDA FDC · Chives, raw',
  },
  {
    id: 'waterspinach',
    name: '空心菜',
    alias: ['蕹菜'],
    group: '叶菜',
    per100g: nut({ k: 250, K: 243, ca: 99, fe: 2.3 }),
    portion: [P('半碗', 100), P('一盘', 200)],
    source: '《中国食物成分表》第 6 版；维生素 K 按同类叶菜近似',
  },
  {
    id: 'tonghao',
    name: '茼蒿',
    group: '叶菜',
    per100g: nut({ k: 250, K: 220, ca: 73, fe: 2.5 }),
    portion: [P('半碗', 100), P('一盘', 200)],
    source: '《中国食物成分表》第 6 版；维生素 K 按同类叶菜近似',
  },

  /* ---------------- 根茎 10 ---------------- */
  {
    id: 'carrot',
    name: '胡萝卜',
    group: '根茎',
    per100g: nut({ k: 13.2, K: 320, ca: 33, fe: 0.3 }),
    portion: [P('半根', 60), P('一根', 120)],
    source: 'USDA FDC · Carrots, raw',
  },
  {
    id: 'potato',
    name: '土豆',
    alias: ['马铃薯'],
    group: '根茎',
    per100g: nut({ k: 1.9, K: 425, ca: 12, fe: 0.81 }),
    portion: [P('半个', 100), P('一个', 200)],
    source: 'USDA FDC · Potatoes, flesh and skin, raw',
  },
  {
    id: 'sweetpotato',
    name: '红薯',
    group: '根茎',
    per100g: nut({ k: 1.8, K: 337, ca: 30, fe: 0.61 }),
    portion: [P('半个', 100), P('一个', 200)],
    source: 'USDA FDC · Sweet potato, raw',
  },
  {
    id: 'yam',
    name: '山药',
    group: '根茎',
    per100g: nut({ k: 1.5, K: 213, ca: 16, fe: 0.3 }),
    portion: [P('一小段', 80), P('半碗', 150)],
    source: '《中国食物成分表》第 6 版',
  },
  {
    id: 'lotus',
    name: '莲藕',
    group: '根茎',
    per100g: nut({ k: null, K: 556, ca: 39, fe: 1.4 }),
    portion: [P('半碗', 100), P('一碗', 200)],
    source: '《中国食物成分表》第 6 版（维生素 K 未收录）',
  },
  {
    id: 'tomato',
    name: '番茄',
    alias: ['西红柿'],
    group: '根茎',
    per100g: nut({ k: 7.9, K: 237, ca: 10, fe: 0.27 }),
    portion: [P('一个', 150), P('半个', 75)],
    source: 'USDA FDC · Tomatoes, red, ripe, raw',
  },
  {
    id: 'cucumber',
    name: '黄瓜',
    group: '根茎',
    per100g: nut({ k: 16.4, K: 147, ca: 16, fe: 0.28 }),
    portion: [P('半根', 100), P('一根', 200)],
    source: 'USDA FDC · Cucumber, with peel, raw',
  },
  {
    id: 'eggplant',
    name: '茄子',
    group: '根茎',
    per100g: nut({ k: 3.5, K: 229, ca: 9, fe: 0.23 }),
    portion: [P('半根', 100), P('一盘', 200)],
    source: 'USDA FDC · Eggplant, raw',
  },
  {
    id: 'pumpkin',
    name: '南瓜',
    group: '根茎',
    per100g: nut({ k: 1.1, K: 340, ca: 21, fe: 0.8 }),
    portion: [P('一块', 100), P('一碗', 200)],
    source: 'USDA FDC · Pumpkin, raw',
  },
  {
    id: 'corn',
    name: '玉米',
    alias: ['玉米棒'],
    group: '根茎',
    per100g: nut({ k: 0.3, K: 270, ca: 2, fe: 0.52 }),
    portion: [P('半根', 100), P('一根', 200)],
    source: 'USDA FDC · Corn, sweet, yellow, raw',
  },

  /* ---------------- 豆制品 10 ---------------- */
  {
    id: 'tofu-firm',
    name: '北豆腐',
    alias: ['老豆腐', '卤水豆腐'],
    group: '豆制品',
    per100g: nut({ k: 2.4, K: 106, ca: 138, fe: 2.5 }),
    portion: [P('半块', 100), P('一块', 200)],
    source: '《中国食物成分表》第 6 版；维生素 K 取 USDA · Tofu, raw, firm',
  },
  {
    id: 'tofu-soft',
    name: '南豆腐',
    alias: ['嫩豆腐', '石膏豆腐'],
    group: '豆制品',
    per100g: nut({ k: 2.4, K: 154, ca: 116, fe: 1.5 }),
    portion: [P('半盒', 150), P('一盒', 300)],
    source: '《中国食物成分表》第 6 版',
  },
  {
    id: 'dougan',
    name: '豆干',
    alias: ['香干', '豆腐干'],
    group: '豆制品',
    per100g: nut({ k: 2.4, K: 140, ca: 308, fe: 4.9 }),
    portion: [P('两块', 60), P('一小碟', 100)],
    source: '《中国食物成分表》第 6 版',
  },
  {
    id: 'furu',
    name: '腐乳',
    alias: ['豆腐乳'],
    group: '发酵',
    per100g: nut({ k: null, K: 120, ca: 80, fe: 3.0, ty: 35 }),
    portion: [P('一小块', 10), P('一块', 20)],
    source: `${TY_SRC}；矿物质取《中国食物成分表》第 6 版`,
  },
  {
    id: 'douchi',
    name: '豆豉',
    group: '发酵',
    per100g: nut({ k: null, K: 715, ca: 130, fe: 5.0, ty: 45 }),
    portion: [P('一勺', 10), P('一小碟', 25)],
    source: `${TY_SRC}；矿物质取《中国食物成分表》第 6 版`,
  },
  {
    id: 'natto',
    name: '纳豆',
    group: '发酵',
    per100g: nut({ k: 1103, K: 729, ca: 217, fe: 8.6, ty: 30 }),
    portion: [P('一小盒', 50), P('一盒', 100)],
    source: 'USDA FDC · Natto（维生素 K 主要为 MK-7）；酪胺见公开测定表',
  },
  {
    id: 'soymilk',
    name: '豆浆',
    group: '豆制品',
    per100g: nut({ k: 3.0, K: 123, ca: 15, fe: 0.6, ty: 0 }),
    portion: [P('一杯', 250), P('半杯', 125)],
    source: 'USDA FDC · Soymilk, original；酪胺未检出',
  },
  {
    id: 'edamame',
    name: '毛豆',
    group: '豆制品',
    per100g: nut({ k: 26.8, K: 436, ca: 63, fe: 2.3 }),
    portion: [P('一小碟', 80), P('一碗', 150)],
    source: 'USDA FDC · Edamame, frozen, prepared',
  },
  {
    id: 'soybean',
    name: '黄豆',
    group: '豆制品',
    per100g: nut({ k: 47, K: 1797, ca: 277, fe: 15.7 }),
    portion: [P('一把', 30), P('半碗（干）', 80)],
    source: 'USDA FDC · Soybeans, mature seeds, raw',
  },
  {
    id: 'mungbean',
    name: '绿豆',
    group: '豆制品',
    per100g: nut({ k: 9, K: 787, ca: 81, fe: 6.5 }),
    portion: [P('一把', 30), P('半碗（干）', 80)],
    source: '《中国食物成分表》第 6 版；维生素 K 近似值',
  },

  /* ---------------- 乳制品 4 ---------------- */
  {
    id: 'milk',
    name: '牛奶',
    group: '乳制品',
    per100g: nut({ k: 0.3, K: 132, ca: 113, fe: 0.03, ty: 0 }),
    portion: [P('一杯', 240), P('半杯', 120)],
    source: 'USDA FDC · Milk, whole, 3.25% milkfat',
  },
  {
    id: 'yogurt',
    name: '酸奶',
    group: '乳制品',
    per100g: nut({ k: 0.2, K: 155, ca: 110, fe: 0.05, ty: 0 }),
    portion: [P('一杯', 150), P('一小盒', 100)],
    source: 'USDA FDC · Yogurt, plain, whole milk；新鲜酸奶酪胺极低',
  },
  {
    id: 'cheese',
    name: '奶酪',
    alias: ['芝士'],
    group: '乳制品',
    per100g: nut({ k: 2.8, K: 98, ca: 721, fe: 0.68, ty: 25 }),
    portion: [P('一片', 20), P('一小块', 40)],
    source: `${TY_SRC}（陈年奶酪酪胺最高）；矿物质取 USDA · Cheese, cheddar`,
  },
  {
    id: 'butter',
    name: '黄油',
    group: '乳制品',
    per100g: nut({ k: 7.0, K: 24, ca: 24, fe: 0.02, ty: 0 }),
    portion: [P('一小块', 10), P('一勺', 15)],
    source: 'USDA FDC · Butter, salted',
  },

  /* ---------------- 肉蛋 8 ---------------- */
  {
    id: 'egg',
    name: '鸡蛋',
    group: '肉蛋',
    per100g: nut({ k: 0.3, K: 138, ca: 56, fe: 1.75, ty: 0 }),
    portion: [P('一个', 50), P('两个', 100)],
    source: 'USDA FDC · Egg, whole, raw, fresh',
  },
  {
    id: 'pork-liver',
    name: '猪肝',
    group: '肉蛋',
    per100g: nut({ k: 0, K: 235, ca: 6, fe: 22.6 }),
    portion: [P('一小碟', 50), P('一盘', 100)],
    source: '《中国食物成分表》第 6 版',
  },
  {
    id: 'chicken-liver',
    name: '鸡肝',
    group: '肉蛋',
    per100g: nut({ k: 0, K: 222, ca: 7, fe: 12.0 }),
    portion: [P('一小碟', 50), P('一盘', 100)],
    source: '《中国食物成分表》第 6 版',
  },
  {
    id: 'pork',
    name: '瘦猪肉',
    group: '肉蛋',
    per100g: nut({ k: 0, K: 317, ca: 6, fe: 1.5 }),
    portion: [P('一小份', 80), P('一盘', 150)],
    source: '《中国食物成分表》第 6 版（猪里脊）',
  },
  {
    id: 'beef',
    name: '牛肉',
    group: '肉蛋',
    per100g: nut({ k: 1.5, K: 318, ca: 18, fe: 2.6 }),
    portion: [P('一小份', 80), P('一盘', 150)],
    source: 'USDA FDC · Beef, lean, raw',
  },
  {
    id: 'salmon',
    name: '三文鱼',
    group: '肉蛋',
    per100g: nut({ k: 0.5, K: 363, ca: 9, fe: 0.34 }),
    portion: [P('一小块', 100), P('一份', 150)],
    source: 'USDA FDC · Salmon, Atlantic, farmed, raw',
  },
  {
    id: 'tuna',
    name: '金枪鱼',
    group: '肉蛋',
    per100g: nut({ k: 0, K: 252, ca: 8, fe: 1.0 }),
    portion: [P('一小罐', 80), P('一份', 120)],
    source: 'USDA FDC · Tuna, light, canned in water',
  },
  {
    id: 'shrimp',
    name: '虾',
    group: '肉蛋',
    per100g: nut({ k: 0.3, K: 259, ca: 70, fe: 0.5 }),
    portion: [P('几只', 60), P('一盘', 120)],
    source: 'USDA FDC · Shrimp, raw',
  },

  /* ---------------- 海藻 2 ---------------- */
  {
    id: 'kelp',
    name: '海带',
    group: '海藻',
    per100g: nut({ k: 66, K: 246, ca: 46, fe: 0.9 }),
    portion: [P('一小碟', 50), P('一碗（汤）', 100)],
    source: '《中国食物成分表》第 6 版（鲜海带）；维生素 K 取 USDA · Kelp, raw',
  },
  {
    id: 'nori',
    name: '紫菜',
    group: '海藻',
    per100g: nut({ k: 4, K: 1797, ca: 264, fe: 54.9 }),
    portion: [P('一张', 3), P('一小把（干）', 10)],
    source: '《中国食物成分表》第 6 版（干紫菜）',
  },

  /* ---------------- 水果 4 ---------------- */
  {
    id: 'banana',
    name: '香蕉',
    group: '水果',
    per100g: nut({ k: 0.5, K: 358, ca: 5, fe: 0.26, ty: 0 }),
    portion: [P('半根', 60), P('一根', 120)],
    source: 'USDA FDC · Bananas, raw',
  },
  {
    id: 'orange',
    name: '橙子',
    group: '水果',
    per100g: nut({ k: 0, K: 181, ca: 40, fe: 0.1, ty: 0 }),
    portion: [P('一个', 180), P('半个', 90)],
    source: 'USDA FDC · Oranges, raw',
  },
  {
    id: 'grapefruit',
    name: '西柚',
    alias: ['柚子', '文旦'],
    group: '水果',
    per100g: nut({ k: 0, K: 135, ca: 22, fe: 0.08, ty: 0, fc: true }),
    portion: [P('半个', 150), P('一个', 300)],
    source: 'USDA FDC · Grapefruit, raw（呋喃香豆素）',
  },
  {
    id: 'grapefruit-juice',
    name: '葡萄柚汁',
    group: '饮品',
    per100g: nut({ k: 0, K: 162, ca: 9, fe: 0.2, ty: 0, fc: true }),
    portion: [P('一杯', 200), P('半杯', 100)],
    source: 'USDA FDC · Grapefruit juice, raw（呋喃香豆素）',
  },

  /* ---------------- 饮品 4 ---------------- */
  {
    id: 'strong-tea',
    name: '浓茶',
    group: '饮品',
    per100g: nut({ k: 0, K: 37, ca: 3, fe: 0.02, caf: 55 }),
    portion: [P('一杯', 200), P('一大杯', 300)],
    source: 'USDA FDC · Tea, brewed（浓泡按 1.4 倍折算）',
  },
  {
    id: 'coffee',
    name: '咖啡',
    group: '饮品',
    per100g: nut({ k: 0, K: 49, ca: 2, fe: 0.01, caf: 60 }),
    portion: [P('一杯', 200), P('一小杯', 100)],
    source: 'USDA FDC · Coffee, brewed',
  },
  {
    id: 'beer',
    name: '啤酒',
    group: '饮品',
    per100g: nut({ k: 0, K: 27, ca: 4, fe: 0.02, ty: 0.2, caf: 0, alc: 3.9 }),
    portion: [P('一罐', 330), P('半瓶', 250)],
    source: 'USDA FDC · Beer, regular；酪胺取公开测定表下限',
  },
  {
    id: 'wine',
    name: '红酒',
    group: '饮品',
    per100g: nut({ k: 0, K: 127, ca: 8, fe: 0.5, ty: 2, caf: 0, alc: 10.5 }),
    portion: [P('一杯', 150), P('半杯', 75)],
    source: 'USDA FDC · Wine, table, red；酪胺取公开测定表中位值',
  },

  /* ---------------- 调味 / 腌制 3 ---------------- */
  {
    id: 'salt-substitute',
    name: '代盐（氯化钾）',
    group: '调味',
    per100g: nut({ k: 0, K: 15700, ca: 0, fe: 0 }),
    portion: [P('一小勺', 2), P('一平勺', 4)],
    source: '按低钠盐含 30% 氯化钾折算（K 约 52.4%）；各品牌差异大',
  },
  {
    id: 'sausage',
    name: '腊肠',
    alias: ['香肠'],
    group: '调味',
    per100g: nut({ k: null, K: 300, ca: 20, fe: 2.0, ty: 12 }),
    portion: [P('半根', 30), P('一根', 60)],
    source: `${TY_SRC}；矿物质取《中国食物成分表》第 6 版`,
  },
  {
    id: 'salted-fish',
    name: '咸鱼',
    group: '调味',
    per100g: nut({ k: null, K: 400, ca: 100, fe: 1.5, ty: 25 }),
    portion: [P('一小块', 30), P('一碟', 60)],
    source: `${TY_SRC}；矿物质取《中国食物成分表》第 6 版`,
  },

  /* ---------------- 谷薯 6 ----------------
   * 补这一组的原因：原来的 55 项里没有一样主食，用户记不全一餐饭，
   * 「按日聚合 → 趋势判断」的链路就失真了。主食对维生素 K 的贡献接近 0，
   * 但对钾、铁是日积月累的来源，不能因为「维 K 用不上」就整组缺席。
   */
  {
    id: 'rice',
    name: '米饭',
    alias: ['白米饭', '大米饭'],
    group: '谷薯',
    per100g: nut({ k: 0, K: 30, ca: 7, fe: 0.3, ty: 0 }),
    portion: [P('半碗', 75), P('一碗', 150), P('一大碗', 220)],
    source: '《中国食物成分表》第 6 版 · 稻米（蒸，代表值）',
  },
  {
    id: 'mantou',
    name: '馒头',
    alias: ['白馒头', '馍'],
    group: '谷薯',
    per100g: nut({ k: 0, K: 138, ca: 38, fe: 1.8, ty: 0 }),
    portion: [P('半个', 50), P('一个', 100)],
    source: '《中国食物成分表》第 6 版 · 馒头（标准粉）',
  },
  {
    id: 'noodles',
    name: '面条（煮）',
    alias: ['挂面', '汤面', '面'],
    group: '谷薯',
    per100g: nut({ k: 0, K: 36, ca: 12, fe: 0.6, ty: 0 }),
    portion: [P('一小碗', 120), P('一碗', 200), P('一大碗', 280)],
    source: '《中国食物成分表》第 6 版 · 挂面（煮）',
  },
  {
    id: 'congee',
    name: '白粥',
    alias: ['大米粥', '稀饭', '粥'],
    group: '谷薯',
    per100g: nut({ k: 0, K: 13, ca: 5, fe: 0.1, ty: 0 }),
    portion: [P('一碗', 250), P('一小碗', 150)],
    source: '《中国食物成分表》第 6 版 · 大米粥',
  },
  {
    id: 'oats',
    name: '燕麦片',
    alias: ['燕麦', '麦片'],
    group: '谷薯',
    per100g: nut({ k: 2.0, K: 429, ca: 54, fe: 4.72, ty: 0 }),
    portion: [P('一份（干）', 40), P('两勺（干）', 25)],
    source: 'USDA FDC · Oats, raw（ID 2346397）',
  },
  {
    id: 'wholewheat-bread',
    name: '全麦面包',
    alias: ['全麦吐司', '吐司'],
    group: '谷薯',
    per100g: nut({ k: 1.0, K: 254, ca: 107, fe: 2.5, ty: 0 }),
    portion: [P('一片', 35), P('两片', 70)],
    source: 'USDA FDC · Bread, whole-wheat',
  },

  /* ---------------- 菌菇 2 ---------------- */
  {
    id: 'shiitake',
    name: '香菇（鲜）',
    alias: ['香菇', '冬菇'],
    group: '菌菇',
    per100g: nut({ k: 0, K: 300, ca: 2, fe: 0.4, ty: 0 }),
    portion: [P('三朵', 60), P('一小盘', 100)],
    source: '《中国食物成分表》第 6 版 · 香菇（鲜）',
  },
  {
    id: 'wood-ear',
    name: '木耳（干）',
    alias: ['黑木耳', '云耳'],
    group: '菌菇',
    per100g: nut({ k: null, K: 757, ca: 247, fe: 97.4, ty: 0 }),
    portion: [P('一小把（干）', 5), P('一把（干）', 10)],
    source:
      '《中国食物成分表》第 6 版 · 黑木耳（干重）。注意：干重浓缩，5g 干 ≈ 50g 水发，按实际吃的干重记账',
  },

  /* ---------------- 肉蛋（补 4 项） ---------------- */
  {
    id: 'chicken-breast',
    name: '鸡胸肉',
    alias: ['鸡胸', '鸡脯肉'],
    group: '肉蛋',
    per100g: nut({ k: 0.3, K: 256, ca: 5, fe: 0.4, ty: 0 }),
    portion: [P('一块', 120), P('半块', 60)],
    source: 'USDA FDC · Chicken, breast, raw',
  },
  {
    id: 'lamb',
    name: '羊肉（瘦）',
    alias: ['羊肉', '瘦羊肉'],
    group: '肉蛋',
    per100g: nut({ k: 0, K: 232, ca: 6, fe: 2.3, ty: 0 }),
    portion: [P('一份', 80), P('涮肉一盘', 150)],
    source: '《中国食物成分表》第 6 版 · 羊肉（瘦）',
  },
  {
    id: 'grass-carp',
    name: '草鱼',
    alias: ['鲩鱼', '草鲩'],
    group: '肉蛋',
    per100g: nut({ k: 0, K: 312, ca: 38, fe: 0.8, ty: 0 }),
    portion: [P('一段', 100), P('一条（净肉）', 300)],
    source: '《中国食物成分表》第 6 版 · 草鱼',
  },
  {
    id: 'pig-blood',
    name: '猪血',
    alias: ['血豆腐', '猪红'],
    group: '肉蛋',
    per100g: nut({ k: 0, K: 56, ca: 4, fe: 8.7, ty: 0 }),
    portion: [P('一块', 80), P('一份', 150)],
    source: '《中国食物成分表》第 6 版 · 猪血（血红素铁，吸收率高于植物铁）',
  },
]

export const FOODS: Food[] = RAW

export const FOOD_BY_ID: Record<string, Food> = Object.fromEntries(
  FOODS.map((f) => [f.id, f]),
)

export const FOOD_GROUPS: FoodGroup[] = [
  '叶菜',
  '谷薯',
  '根茎',
  '豆制品',
  '菌菇',
  '发酵',
  '乳制品',
  '肉蛋',
  '海藻',
  '水果',
  '饮品',
  '调味',
]

/** 常用（默认「常用」标签页），按家庭餐桌出现频率挑 14 项 */
export const COMMON_FOOD_IDS = [
  'rice',
  'mantou',
  'spinach',
  'bokchoy',
  'broccoli',
  'tomato',
  'potato',
  'tofu-firm',
  'egg',
  'chicken-breast',
  'pork',
  'milk',
  'banana',
  'coffee',
]

export function foodName(id: string): string {
  return FOOD_BY_ID[id]?.name ?? id
}
