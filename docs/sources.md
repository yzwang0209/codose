# 数据来源

获取日期：2026-11-17。所有数值均可在 `src/data/*.ts` 的 `source` 字段逐条追溯。

## 1. 营养成份

| 来源 | 授权 | 用途 | 条目示例 |
|---|---|---|---|
| USDA FoodData Central | 公有领域 | 维生素 K、钾、钙、铁、咖啡因、酒精 | `Spinach, raw`、`Natto`、`Cheese, cheddar` |
| 《中国食物成分表》第 6 版 | 仅引用数值，不打包原始表格 | 中式食物的矿物质与部分维生素 | 北豆腐、豆干、紫菜、猪肝、空心菜 |

处理原则：

- 同一食物两个来源都能查到且差异 < 20% 时取 USDA（国际可比），否则取中国表（更贴近本地饮食）。
- 只有中国表有、USDA 无对应条目的（油麦菜、芥蓝、茼蒿、山药、莲藕），`source` 里注明「近似」或直接写中国表。
- 维生素 K 中国表覆盖不全，缺失写 `null`（如莲藕）。这是刻意的：宁可在界面显示「未收录」，也不用邻类蔬菜硬填一个数。

### 1.1 后补的 12 项

2026-11 补了 12 项主食与家常蛋白，来源单独列出，便于核对：

| 食物 | 来源 | 备注 |
|---|---|---|
| 米饭、馒头、面条（煮）、白粥 | 《中国食物成分表》第 6 版 | 熟重；米饭钾 30mg/100g、馒头 138mg/100g |
| 燕麦片 | USDA FDC `Oats, raw` | 干重；钾 429mg/100g |
| 全麦面包 | USDA FDC `Bread, whole-wheat` | 钙 107mg/100g，高于白面包 |
| 香菇（鲜） | 《中国食物成分表》第 6 版 | 钾 300mg/100g |
| 木耳（干） | 《中国食物成分表》第 6 版 | **干重**：铁 97.4mg/100g 是浓缩结果，5g 干 ≈ 50g 水发 |
| 鸡胸肉 | USDA FDC `Chicken, breast, raw` | 生重 |
| 羊肉（瘦）、草鱼、猪血 | 《中国食物成分表》第 6 版 | 猪血铁 8.7mg/100g，为血红素铁 |

> 木耳按干重记账是一个刻意的选择：如果改成「水发木耳」的数值，用户按自己泡发的一碗记录会低估铁摄入；按干重记、份量设成 5–10g，反而更接近真实的干物质摄入。界面份量标签写「（干）」提醒。

## 2. 酪胺

发酵与腌制食品的酪胺含量个体差异极大，文献中同一类食品可相差一个数量级（腐乳 10–100 mg/100g）。

- 本表取**文献中位值**：腐乳 35、豆豉 45、纳豆 30、陈年奶酪 25、咸鱼 25、腊肠 12（单位 mg/100g）。
- 新鲜乳制品、肉蛋、蔬果记为 `0`（未检出），而不是 `null`，因为这些类别确实不含或含量低于检出限。
- 啤酒 0.2、红酒 2：取公开测定表的下限与中位值。
- 界面在涉及酪胺的规则里统一标注「发酵类波动大」。

代表性文献方向：Shalaby AR 关于发酵食品生物胺的综述；MAOI 饮食限制清单（多国精神科共识）。逐条核对情况见 `rules.md` 第 6 节。

## 3. 药品说明书

| 药物 | 文件 | 引用的段落 |
|---|---|---|
| 华法林 | Coumadin PI | Warnings（维生素 K 摄入稳定、酒精） |
| 苯乙肼 | Nardil PI | Warnings（低酪胺饮食） |
| 反苯环丙胺 | Parnate PI | Warnings（高血压危象） |
| 司来吉兰 | Eldepryl PI | Warnings（剂量相关酪胺限制） |
| 利奈唑胺 | Zyvox PI | Warnings（可逆非选择性 MAOI） |
| 辛伐他汀 | Zocor PI | Contraindications（葡萄柚汁） |
| 阿托伐他汀 | Lipitor PI | Drug Interactions（大量葡萄柚汁） |
| 非洛地平 | Plendil PI | Drug Interactions（AUC 约 2 倍） |
| 环孢素 | Neoral PI | Drug Interactions（CYP3A4 / P-gp） |
| 胺碘酮 | Cordarone PI | Warnings（含碘量、甲状腺） |
| 地高辛 | Lanoxin PI | Drug Interactions（高纤维） |
| 左甲状腺素 | Synthroid / 优甲乐 | Dosage and Administration（间隔 4 小时） |
| 四环素 | FDA 通用名标签 | Drug Interactions（钙镁铁） |
| 左氧氟沙星 | Levaquin PI | Drug Interactions（间隔 2 小时） |
| 环丙沙星 | Cipro PI | Drug Interactions（乳制品） |
| 二甲双胍 | Glucophage PI | Warnings（酒精与乳酸酸中毒） |
| 螺内酯 | Aldactone PI | Warnings（高钾） |
| 依那普利 | Vasotec PI | Warnings（高钾） |
| 氯沙坦 | Cozaar PI | Warnings（高钾） |
| 阿司匹林 | FDA 标签 | Warnings（酒精与消化道出血） |
| 碳酸锂 | Lithobid PI | Warnings（钠摄入变化） |
| 奥美拉唑 | Prilosec PI | Warnings 明载 B12 与低镁，**未明载铁**；铁一条为机制推断（胃酸减少 → 二价铁吸收下降） |
| 碳酸钙 | **营养学文献**（Hallberg 1991） | FDA OTC 钙标签无铁段；钙抑制非血红素铁吸收的依据来自营养学文献 |
| 硫酸亚铁 | **营养学文献**（Hallberg 1991） | 本次核对的标签无钙段；钙与铁竞争吸收的依据来自营养学文献 |
| 对乙酰氨基酚 | 泰诺林说明书 | Warnings（服药期间不得饮酒、每日最大剂量） |
| 甲硝唑 | 甲硝唑片说明书 | Warnings（用药期间及停药后 3 天内禁酒） |
| 头孢呋辛酯 | 西力欣说明书 | Warnings（用药期间及停药后一周内避免饮酒） |
| 布洛芬 | Advil / 布洛芬说明书 | Warnings（避免与酒精同服） |
| 氨氯地平 | FDA Norvasc 标签 7.3 / EU SmPC 4.5 | 结论不一致：FDA「240 mL 西柚汁无显著影响」，EU「因 CYP3A4 多态性不推荐」 |
| 硝苯地平 | Procardia / Adalat 标签 · Other Interactions | 西柚汁使 AUC 与 Cmax 约翻倍、半衰期不变，原文明确 Avoid ingestion of grapefruit |
| 维拉帕米 | Calan PI · Drug Interactions | Grapefruit juice may increase plasma levels；另 Alcohol 升高血醇浓度并延长作用 |
| 格列本脲 | DiaBeta PI · Warnings | 饮酒是低血糖诱因之一，老年人症状不典型 |
| 格列美脲 | Amaryl PI · 7.1 | 急性与慢性饮酒均可强化或削弱降糖作用，方向不可预测 |

说明书原文属于公有领域（美国政府出版物），可引用原句；商品名仅作识别，不构成推荐。

## 4. 临床文献

| 主题 | 文献 | 用在哪 |
|---|---|---|
| 西柚与 CYP3A4 | Bailey DG et al. Grapefruit-medication interactions. CMAJ. 2013 | 抑制作用可持续 24–72 小时 |
| 纳豆 MK-7 | Schurgers LJ et al. Vitamin K-containing dietary supplements. Blood. 2007 | MK-7 半衰期约 3 天 |
| 对乙酰氨基酚肝毒性 | Larson AM et al. Acetaminophen-induced acute liver failure. Hepatology. 2005 | 治疗剂量下的无意过量占比 |
| 双硫仑样反应 | 双硫仑样反应诊治专家共识（2019） | 甲硝唑、头孢类的乙醛脱氢酶抑制 |
| 西柚与 CCB | Bailey DG et al. Grapefruit-medication interactions. CMAJ. 2013 | 二氢吡啶类 CCB 的血药浓度升高 |
| 咖啡与左甲状腺素 | Benvenga S et al. Thyroid. 2008 | 吸收下降约 30% |
| 大豆与甲状腺 | Messina M, Redmond G. Thyroid. 2006 | 大豆蛋白影响吸收 |
| 华法林与维生素 K | Holbrook AM et al. Arch Intern Med. 2005 | 摄入量与 INR 的剂量关系 |
| 华法林基因剂量（IWPC） | International Warfarin Pharmacogenetics Consortium. N Engl J Med. 2009;360:753-64. doi:10.1056/NEJMoa0809329 | 用 VKORC1、CYP2C9、年龄、身高、体重预测稳定期周剂量，解释约 47% 的变异 |

## 4.1 可点击来源

说明书与文献都按「能点开核对」的最低标准列出下面这些入口。数据库类给检索页，不给易失效的深链接。

| 用途 | 链接 |
|---|---|
| 药品说明书总入口（DailyMed，美国 NLM） | <https://dailymed.nlm.nih.gov/dailymed/> |
| 氨氯地平 Norvasc 标签（含 7.3 西柚汁） | <https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fb0bdb7f-1041-4c73-bdf9-02679b32c3ce> |
| 华法林基因剂量 IWPC 2009 | <https://doi.org/10.1056/NEJMoa0809329> |
| 食物营养成分（USDA FoodData Central） | <https://fdc.nal.usda.gov/> |
| 华法林 × 维生素 K 摄入波动 | <https://pubmed.ncbi.nlm.nih.gov/?term=warfarin+vitamin+K+intake+variability> |
| 酪胺与 MAOI 饮食限制 | <https://pubmed.ncbi.nlm.nih.gov/?term=tyramine+MAOI+dietary+restriction> |
| 西柚与 CYP3A4（底物清单与机制） | <https://pubmed.ncbi.nlm.nih.gov/?term=grapefruit+CYP3A4+interaction> |

> 中国食物成分表第 6 版为纸质出版物，无官方在线条目，逐条数值在 `foods.ts` 的 `source` 字段注明表号与条目名。

## 5. 已知的数据局限

1. **食物成分是平均值**：同一把菠菜的维生素 K 可相差 30% 以上，季节、部位、烹调方式都会影响。
2. **酪胺是最不确定的一类**：发酵程度不同，同品牌不同批次也可能翻倍。
3. **代理指标**：膳食纤维用「黄豆 / 绿豆 / 玉米」代理，钠负荷用「腊肠 / 咸鱼 / 腐乳」代理——因为 `Food` 模型里没有 fiber 与 sodium 字段。这是模型层面的取舍：代理指标只在「有没有明显过量」这个粒度上成立，不做精确定量。
4. **剂量参考与风险评分是两套东西**：IWPC 模型（华法林）给出的是**群体剂量参考**，不进入风险评分；风险评分本身仍是人群层面的，不考虑肝肾功能、INR 与全部合并用药。
5. **PK 模型只做审计，不做预测**：一室模型（`lib/pk.ts`）用说明书 t½ 与 Tmax 推算浓度曲线，用于检查规则时间窗是否偏宽或偏窄（`docs/pk-validation.md`），**不参与评分**，也没有做 PBPK、食物对吸收速率的影响、蛋白结合与组织分布。

## 6. 关于版权

- 中国食物成分表：只引用单个数值并在 `source` 标注条目，不复制表格结构、不打包原始数据。
- 说明书：美国政府出版物，公有领域。
- 文献：只引用结论与出处，不转载图表。
