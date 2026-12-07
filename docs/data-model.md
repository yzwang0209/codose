# 数据模型

全站字段定义的唯一来源是 `src/lib/types.ts`。本文件是它的说明与约束清单：改字段先改类型，再改这里。

## 0. 三层结构（理解后面所有内容的前提）

```
Product（商品药 · 18→19 个）   药盒上印的名字，如「感冒灵颗粒」
   │  ingredients[]
   ▼
Drug（药理实体 · 29 种）        通用名/成分名，如「对乙酰氨基酚」
   │  被 rules 引用
   ▼
Rule（规则 · 35 条）            成分 × 食物/营养素的交互
```

**为什么要分成三层**：用户手里拿的是药盒（Product），系统判断靠的是成分（Drug），中间那一步「翻译」如果缺失，后面算得再准也没有输入。把 Product 塞进 `Drug.aliases` 会丢掉「一个商品含几种成分」的事实，也无法表达「藿香正气水自带酒精」这类不属于任何单一成分的属性。

## 1. Food（67 项）

```ts
interface Food {
  id: string
  name: string
  alias?: string[]
  group: FoodGroup
  per100g: FoodNutrients
  portion: { label: string; grams: number }[]
  source: string
}
```

| 字段 | 类型 | 约束 | 说明 |
|---|---|---|---|
| `id` | string | 唯一、kebab-case | 稳定标识，规则与记录都引用它 |
| `name` | string | 非空 | 中式常用名 |
| `alias` | string[] | 可空 | 搜索用，如「西红柿」 |
| `group` | 枚举 | 12 组之一 | 见下 |
| `per100g` | 对象 | 8 个字段，缺失为 `null` | 每 100g 可食部 |
| `portion` | 数组 | 至少 1 项，`grams > 0` | 第 0 项是「一份」，食物类规则以它为暴露度 1.0 |
| `source` | string | 非空 | 具体条目名，不写「网上查的」 |

### 1.1 per100g 字段

| 字段 | 单位 | 典型来源 | 缺失 |
|---|---|---|---|
| `vitaminK_ug` | µg | USDA / 中国食物成分表 | `null` → 界面「未收录」 |
| `potassium_mg` | mg | 同上 | `null` |
| `calcium_mg` | mg | 同上 | `null` |
| `iron_mg` | mg | 同上 | `null` |
| `tyramine_mg` | mg | 公开酪胺测定表 | `null`；未检出写 `0` |
| `caffeine_mg` | mg | USDA（按 100mL ≈ 100g） | `null` |
| `alcohol_g` | g | USDA | `null` |
| `furanocoumarin` | boolean | 西柚 / 葡萄柚汁为 `true` | 不参与剂量计算，仅作标记 |

**空值与零的区别**：`null` = 未收录 / 未测定；`0` = 测定结果为零（如牛奶的酪胺、鸡蛋的咖啡因）。界面必须能区分，禁止用 0 代替缺失。

### 1.2 分组

```
叶菜 · 谷薯 · 根茎 · 豆制品 · 菌菇 · 发酵 · 乳制品 · 肉蛋 · 海藻 · 水果 · 饮品 · 调味
```

前 9 组是常规分类。另设三组，理由都是「混在别的组里会误导」：

| 分组 | 理由 |
|---|---|
| `海藻` | 海带与紫菜按植物学不属于叶菜，且是「碘负荷」与「高钾」两条规则的靶点，单独成组比塞进叶菜更准确 |
| `谷薯` | 主食每天必吃。原分类里没有它的位置，用户记不全一餐饭，「按日聚合 → 趋势判断」的链路就失真了 |
| `菌菇` | 香菇、木耳的钾与铁含量与叶菜差异明显，混在根茎里会误导 |

### 1.3 数量

**67 项 = 基础 55 项 + 主食与家常蛋白 12 项。**

| 分组 | 新增 | 关键理由 |
|---|---|---|
| 谷薯 | 米饭、馒头、面条（煮）、白粥、燕麦片、全麦面包 | 每天必吃；维生素 K ≈ 0，但钾、铁是日积月累的来源 |
| 菌菇 | 香菇（鲜）、木耳（干） | 钾密度高，且是家常高频食材 |
| 肉蛋 | 鸡胸肉、羊肉（瘦）、草鱼、猪血 | 猪血的铁 8.7mg/100g 是血红素铁，与铁剂/PPI 规则直接相关 |

合计 **67 项**。`docs/coverage.csv` 的矩阵由 `scripts/coverage.ts` 生成，列数即食物数。

## 2. Drug（29 种）

```ts
interface Drug {
  id: string
  name: string          // 通用名
  brand?: string        // 常见商品名，仅作识别（自由文本，可能含多个）
  aliases?: string[]    // 商品名、俗称、简写；参与搜索
  class: string         // 药理分类
  halfLifeHours?: number
  tmaxHours?: number    // 说明书达峰时间，与 halfLifeHours 一起供 PK 审计使用
  notes: string         // 一句人话
  dietFlags: string[]   // 详情页标签
  sources: Source[]
}
```

`halfLifeHours` 与 `tmaxHours` 只用于 PK 审计（`lib/pk.ts`）与详情页文案，**不参与风险评分**——评分仍是「剂量阈值 × 时间窗」，PK 模型负责检查窗口宽度是否合理，见 `docs/pk-validation.md`。目前 10 种药有 Tmax，其余药物回退到纯时间窗。

### 2.1 brand 与 aliases 的分工

`brand` 是历史字段，自由文本（如 `'芬兰华法林 / Coumadin'`），搜索时会按 `/`、`、`、`,` 拆开当作额外别名。

`aliases` 是有序的商品名清单，**参与搜索**，且不受格式限制。新增药物时优先写 `aliases`，`brand` 只为详情页展示保留。

之所以要这一层：`CommandPalette` 原来只匹配 `name` 和 `class`，搜「芬必得」「络活喜」「优甲乐」全部零结果——而用户唯一记得的往往就是这些名字。

### 2.2 新增的 4 种

| 药物 | 为什么必须加 |
|---|---|
| 对乙酰氨基酚 | 中国家庭药箱里最高频的解热镇痛成分，藏在几十种复方感冒药里，原库完全没有 |
| 甲硝唑 | 牙痛/牙周炎常开，双硫仑样反应的典型代表 |
| 头孢呋辛酯 | 「头孢配酒」是全民认知，不加说不过去 |
| 氨氯地平 | 最常用的降压药之一，CYP3A4 × 西柚交互明确 |

## 3. Product（19 种）

```ts
interface Product {
  id: string
  name: string            // 包装上的名字
  aliases?: string[]      // 俗称、简写、常见误写
  form: '片剂' | '胶囊' | '颗粒剂' | '口服液' | '糖浆' | '丸剂' | '散剂'
  ingredients: ProductIngredient[]
  flags?: ('含酒精' | '含钾盐' | '含咖啡因' | '含钠')[]
  note?: string
  source: string
}

type ProductIngredient =
  | { kind: 'drug'; drugId: string; doseMg?: number }   // 已收录的成分
  | { kind: 'other'; name: string; note?: string }      // 未收录，如实标注
```

### 3.1 三个设计决定

| 决定 | 理由 |
|---|---|
| 独立成层，不并入 `Drug.aliases` | 一个商品对应多个成分，塞进别名列表会重复且丢失「含几种」的事实 |
| `other` 分支必须保留 | 氯苯那敏、伪麻黄碱、人工牛黄没被收录，就明确写「未收录」，而不是假装它不存在 |
| `flags` 独立于成分 | 「藿香正气水含酒精 40–50%」不属于任何一个成分，却常常是真正的风险源 |

### 3.2 成分展开规则

选中商品后，`addProductRegimens(productId, time)` 会把已收录成分逐个写成 `Regimen`：

- 每个成分一条，`viaProductId` 记录来源，界面显示「由「感冒灵颗粒」带入」；
- 剂量取说明书规格（`ingredient.doseMg`），用户已手动填过的剂量不被覆盖；
- 同一成分已在用药记录里时，只合并服用时间，不新增一条。

### 3.3 反向索引

`productsContaining(drugId)` 返回含某成分的全部商品，用于药详情页的「含此成分的常见药」。这是为「知道成分、不知道药名」的用户准备的入口——例如查到「对乙酰氨基酚」，能看到感冒灵、泰诺林、白加黑、维 C 银翘片等 8 种常见药。

## 4. Rule（35 条）

```ts
interface Rule {
  id: string
  drugId: string
  target: RuleTarget
  windowHours: number
  severity: 1 | 2 | 3
  mechanism: string
  advice: string
  evidence: 'label' | 'literature' | 'consensus'
  source: string
  topic: string
}
```

### 4.1 target 三态

| kind | 需要的字段 | intake 计算 | threshold |
|---|---|---|---|
| `nutrient` | `nutrient` + `threshold` + `unit` | Σ (克数/100) × 每 100g 含量 | 营养素的一餐参考上限 |
| `food` | `foodIds` | Σ (克数 / 该食物一份克数) | 固定 1 份 |
| `group` | `group` | 同 food，按组匹配 | 固定 1 份 |

`group` 目前未被任何规则使用，保留是因为「按食物组触发」是天然的下一类规则（例如「所有发酵类 × MAOI」），接口先留好。

### 4.2 severity

| 值 | 标签 | 用法 |
|---|---|---|
| 1 | 记录 | 证据较弱或仅大量摄入时有意义 |
| 2 | 注意 | 可通过错开时间处理；**最高只能到 2.0 分** |
| 3 | 避免 | 机制明确 + 说明书级证据，可能到达红色区域 |

### 4.3 evidence

| 值 | 界面文案 | 判定标准 |
|---|---|---|
| `label` | 说明书 | 药品说明书原文的禁忌 / 警告 / 用法 |
| `literature` | 临床文献 | 同行评议研究或系统综述 |
| `consensus` | 专家共识 | 学会指南或专家共识文件 |

### 4.4 文案约束

- `mechanism`：讲机制，一句话到两句话，不出现「危险」「严禁」这类情绪词。
- `advice`：必须是「怎么做」——替换、错开、分散、记录，而不是「别吃」。
- `source`：说明书名称 + 章节，或文献作者 + 期刊 + 年份。

## 5. 用户数据

```ts
interface Regimen { id; drugId; doseMg; times: ClockTime[]; note?; viaProductId? }
interface Meal    { id; slot: MealSlot; time: ClockTime; items: FoodEntry[] }
interface FoodEntry { uid; foodId; grams }
```

| 字段 | 校验 | 位置 |
|---|---|---|
| `doseMg` | 0.1 – 5000 | 表单 + `updateRegimen` |
| `time` | `HH:mm`，24 小时制 | `TimeField` 归一化：接受 `1830` / `18:30` / `830` |
| `grams` | 1 – 2000，整数 | `setFoodGrams` 里 `clamp` + `round` |
| `foodId` | 必须存在于 FOODS | 选择器只提供有效 id；渲染时 `FOOD_BY_ID` 兜底跳过 |
| `viaProductId` | 可选，必须存在于 PRODUCTS | 由商品展开时写入，用于「来自感冒灵颗粒」的溯源与「移除整组」 |

`MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack'`，默认时间 07:30 / 12:30 / 18:30 / 15:30。同一天同一 slot 只允许一个餐次；`addFood` 遇到同一食物会合并克数，避免 chip 重复。

## 6. Finding（评估结果）

```ts
interface Finding {
  id                // `${ruleId}::${mealId}`
  ruleId, drugId, drugName, topic
  foodIds: string[]
  foodNames: string[]
  mealId, mealSlot, mealTime, doseTime
  deltaMinutes      // 带符号，负数 = 餐在药前
  intake, threshold, unit
  exposure          // E，0–1.5，保留 3 位
  timeFactor        // T，0–1
  score             // 保留 3 位
  severity, level, mechanism, advice, evidence, source
  partialData?: boolean
}
```

**可复算不变量**：任意 Finding 必须满足

```
score ≈ severity × (0.6 × min(exposure, 1) + 0.4 × timeFactor)
level = score ≥ 2.4 ? avoid : score ≥ 1.4 ? caution : record
```

测试里有一条专门遍历所有输出断言这一点。`partialData` 为 true 表示参与计算的食材里有「未收录」的营养素，`intake` 只是下限，界面标 `*`。

## 7. NutrientStats / StabilityNote

```ts
interface NutrientStats {
  series: { date: ISODate; value: number }[]  // 7 项，升序，最后一项是今天
  mean, sd, cv
  spike: number | null                        // baseline 为 0 时为 null
  baseline: number                            // 非零中位数
  sampleDays: number                          // 非零天数
  evaluable: boolean                          // sampleDays >= 3
}
```

原字段名 `VitaminKStats` 保留为类型别名，既有引用不需要改。

**为什么要泛化**：这套统计本来就与营养素无关。原来只服务维生素 K（因为只有华法林需要看稳定性），但规则表里钾 3 条、钙 5 条、铁 4 条、酪胺 4 条、酒精 3 条——这些营养素同样有「单日超标不算事、连着几天才是事」的问题，却零趋势视图。抽到 `lib/nutrientSeries.ts` 后，一周页可以按需切换。

### 7.1 小数位必须按营养素定

`NUTRIENT_DECIMALS` 表：

| 营养素 | 小数位 | 理由 |
|---|---|---|
| 维生素 K / 钾 / 钙 / 咖啡因 | 0 | 量级在几十到几千，小数无意义 |
| 铁 / 酪胺 | 1 | 常见值 0.1–10mg，取整会抹掉信息 |
| 酒精 | 1 | 一杯啤酒 10g，取整尚可；半杯 5.25g 取整就成了 5 |

原实现对所有营养素一律 `Math.round`，直接把「0.4g 酒精」抹成 0。测试里有一条断言维生素 K 的取整行为不变。

### 7.2 判定阈值

| status | 条件 | 文案口径 |
|---|---|---|
| `insufficient` | `sampleDays < 3` | 「记录不足，暂不评估」 |
| `volatile` | `cv > 0.5` 或 `spike > 2` | 「保持稳定」，不是「停止食用」 |
| `steady` | 其他 | 「保持现在的分量」 |

一周页对每个营养素给一句 `why`（为什么值得看一周）和一句 `action`（具体怎么做），不复用维生素 K 的华法林语境。

## 8. DayRisk

```ts
score = min(100, max(finding.score) × 20 + min(count, 5) × 2)
band  = score < 35 ? 'low' : score < 65 ? 'watch' : 'adjust'
```

界面不展示「越高越危险」的仪表盘，只给三段文字：低 / 需要注意 / 建议调整。

## 9. 持久化

```ts
localStorage['codose.v1'] = {
  state: { regimens, days, isDemo },
  version: 1
}
```

`activeDate` 与 `savedAt` 不落盘。`version` 预留给未来的迁移函数；当前没有迁移逻辑，字段变更需要提升版本号并写 `migrate`。
