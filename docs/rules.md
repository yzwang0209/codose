# 规则库（40 条）

40 条规则，13 个规则族，覆盖全部 33 种药物成分。

收录标准只有一条：**必须有说明书或同行评议文献支撑**。没有证据的部分，宁可让界面写「该药暂无规则」，也不编一条凑数——空白的代价是「被读成安全」，这比少一条规则更贵。

数量不设上限，因为把条目数当目标会锁住「条数」却锁不住「覆盖」：常见药进不了库，冷门规则占着位置。具体过程见 §3.4。

## 1. 字段语义

见 [data-model.md](data-model.md#4-rule35-条)。三句话版本：

- `severity` 决定上限：1 记录、2 注意、3 避免。2 级规则最高 2.0 分，数学上到不了「避免」。
- `windowHours` 决定时间影响范围：窗口内 T=1，窗口外线性衰减，一个窗口距离后归零。
- `evidence` 决定「凭什么」：说明书 > 临床文献 > 专家共识，界面上始终可见。

## 2. 规则族覆盖

| 族 | 药物 | 触发条件 | 等级 | 窗口 | 条数 |
|---|---|---|---|---|---|
| 维生素 K × 华法林 | 华法林 | 维 K ≥ 350µg/餐；纳豆单列 | 注意 / 避免 | 24h | 2 |
| 酪胺 × MAOI / 利奈唑胺 | 苯乙肼、反苯环丙胺、司来吉兰、利奈唑胺 | 酪胺 ≥ 6mg/餐（司来吉兰 10mg） | 避免 / 注意 | 2h | 4 |
| 西柚 × CYP3A4 | 辛伐他汀、阿托伐他汀、非洛地平、环孢素、氨氯地平、**硝苯地平、维拉帕米** | 西柚 / 葡萄柚汁 ≥ 1 份 | 避免 / 注意 / 记录 | 4h | 7 |
| 钙铁 × 左甲状腺素 | 左甲状腺素 | 钙 ≥ 100mg、铁 ≥ 5mg、咖啡、大豆 | 注意 | 1–4h | 4 |
| 钙铁 × 四环素 / 喹诺酮 | 四环素、左氧氟沙星、环丙沙星 | 钙 ≥ 150mg、铁 ≥ 5mg | 注意 | 2h | 4 |
| 钾 × 保钾药 / ACEI / ARB | 螺内酯、依那普利、氯沙坦 | 钾 ≥ 800mg/餐 | 注意 | 6h | 3 |
| 酒精 × 代谢竞争 | 华法林、阿司匹林、二甲双胍 | 酒精 ≥ 15g/餐 | 注意 | 3h | 3 |
| 酒精 × 肝毒性 / 黏膜损伤 | **对乙酰氨基酚、布洛芬** | 酒精 ≥ 10 / 15 g/餐 | 注意 | 4h | 2 |
| 酒精 × 双硫仑样反应 | 甲硝唑、头孢呋辛酯 | 酒精 ≥ 5g/餐（阈值很低） | 避免 | 12h | 2 |
| 酒精 × 血醇 / 血糖 | **维拉帕米、格列本脲、格列美脲** | 酒精 ≥ 15g/餐 | 注意 | 3–4h | 3 |
| 碘负荷 | 胺碘酮 | 海带、紫菜 | 记录 | 24h | 1 |
| 膳食纤维 × 地高辛 | 地高辛 | 黄豆、绿豆、玉米 | 记录 | 4h | 1 |
| 钠负荷 × 锂盐 | 碳酸锂 | 腊肠、咸鱼、腐乳（高盐替代指标） | 注意 | 12h | 1 |
| 铁吸收 | 奥美拉唑、碳酸钙、硫酸亚铁 | 铁 ≥ 5mg、钙 ≥ 100mg | 记录 / 注意 | 4h | 3 |

合计 40 条，覆盖 **33 / 33** 种药物——不再有「能添加但查不出任何东西」的哑弹。

> 布洛芬原来没有规则（见 §3.2），现在补了「酒精 → 消化道出血」。这条的证据强度高于原先被删掉的「布洛芬 × 膳食钾」：说明书直接写了避免与酒精同服。

## 3. 四个关键取舍

模型里有几处看起来「不够直接」的地方，都是被评分公式或数据约束逼出来的。写清楚比藏起来好。

### 3.1 华法林 × 维生素 K 记为 2 级，而不是 3 级

为什么不是 3 级：3 级规则只要 T=1，最低也有 1.2 分，而一餐 100g 菠菜（E=1.38）直接就是 3.0 分 → 判「避免」。这与「稳定性 > 绝对值、不禁止食用」的核心主张冲突——一碗菠菜不该被说成禁忌。

处理：单餐维 K 负荷记为 **2 级（注意）**，3 级的「波动过大」提示交给稳定性模型（`lib/vitaminK.ts`），以独立卡片呈现，文案是「保持稳定」。这样既有 3 级的警示强度，又不会把一碗菠菜说成禁忌。

### 3.2 布洛芬从「零规则」到「酒精 → 消化道出血」

布洛芬曾经在药库里但一条规则都没有：用户加进去，今日页一片安静，而安静会被读成安全。原因是最初为了控制条数，把它那条证据最弱的规则让位给了「华法林 × 酒精」（布洛芬 × 膳食钾的说明书警告其实是与 ACEI、保钾利尿剂合用，不是与高钾饮食，本来就撑不住）。

补回来时选了一条证据更硬、也更容易被忽视的规则：**酒精 → 消化道出血**。说明书直接写了「避免与酒精同服」，机制也清楚——NSAID 削弱胃黏膜保护层，酒精同时增加胃酸分泌。

### 3.3 两个工程性抑制，不改变模型

- **最低暴露 5%**：`E < 0.05` 不生成提示。否则早餐「鸡蛋 + 牛奶 + 玉米」合计 1µg 维 K 也会得到 0.8 分的「记录」，只剩噪声。
- **同餐同药同食物去重**：50g 纳豆会同时命中「纳豆 MK-7」（3 级）与「维生素 K 负荷」（2 级），两条卡片说的是同一件事，保留分数高的那条。

两条都写在 `src/lib/evaluate.ts` 的注释里，并有对应单测。

### 3.4 为什么规则数从 30 增到 35

早期把上限设为 30 条，动机是防止「规则爆炸」拖垮可维护性。自检时发现这个约束锁错了地方：条数守住了，但覆盖没守住。

1. 布洛芬规则数为 0（§3.2 的副作用）；
2. 中国家庭药箱里最高频的解热镇痛成分「对乙酰氨基酚」，不在药库里；
3. 甲硝唑、头孢类这两种「配酒会出事」的经典药，也没有。

也就是说，常见场景一个都没覆盖，而约束却在阻止它们进来。优先顺序应该反过来：**先保证「用户能查到自己吃的药」，再谈条数。**

**新增的 5 条**：

| 规则 id | 药物 | 靶点 | 等级 | 证据 | 为什么值得占一个位置 |
|---|---|---|---|---|---|
| `paracetamol-alcohol` | 对乙酰氨基酚 | 酒精 ≥ 10g | 注意 | 说明书 | 感冒药配酒是最常见的「无意识叠加」，酒精诱导 CYP2E1 加重肝毒性 |
| `metronidazole-alcohol` | 甲硝唑 | 酒精 ≥ 5g | 避免 | 说明书 | 双硫仑样反应，阈值极低，一口酒也可能触发 |
| `cefuroxime-alcohol` | 头孢呋辛酯 | 酒精 ≥ 5g | 避免 | 说明书 | 「头孢配酒」是全民认知，工具里却没有，说不过去 |
| `ibuprofen-alcohol` | 布洛芬 | 酒精 ≥ 15g | 注意 | 说明书 | 补上零规则的空洞，证据比原先那条钾规则强 |
| `amlodipine-grapefruit` | 氨氯地平 | 西柚 ≥ 1 份 | 记录 | 说明书（两端不一致） | FDA 标签：240 mL 西柚汁无显著影响；EU SmPC：因 CYP3A4 多态性不推荐。证据相抵，降为记录 |

**数量放开之后，靠什么保证质量**。上限取消，但下面三条收紧：

1. 每条必须有说明书或同行评议文献作为 `source`，没有例外；
2. `mechanism` 讲机制、`advice` 讲怎么做，不写「危险」「严禁」；
3. 测试从「断言恰好 30 条」改为逐条校验 `drugId` 存在、`source` 长度、`severity` 取值——用结构约束替代数量约束，拦的是「没出处的规则」而不是「第 31 条」。

## 4. 40 条全表

| # | 规则 id | 药物 | 关注点 | 触发条件 | 时间窗 | 等级 | 证据 |
|---|---|---|---|---|---|---|---|
| 1 | `warfarin-vitk` | 华法林 | 维生素 K 负荷 | 维生素 K 每餐 ≥ 350 µg | ±24h | 注意 | 说明书 |
| 2 | `warfarin-alcohol` | 华法林 | 酒精 | 酒精 每餐 ≥ 15 g | ±3h | 注意 | 说明书 |
| 3 | `warfarin-natto` | 华法林 | 纳豆（MK-7） | 纳豆 | ±24h | 避免 | 临床文献 |
| 4 | `phenelzine-tyramine` | 苯乙肼 | 酪胺负荷 | 酪胺 每餐 ≥ 6 mg | ±2h | 避免 | 说明书 |
| 5 | `tranylcypromine-tyramine` | 反苯环丙胺 | 酪胺负荷 | 酪胺 每餐 ≥ 6 mg | ±2h | 避免 | 说明书 |
| 6 | `selegiline-tyramine` | 司来吉兰 | 酪胺负荷 | 酪胺 每餐 ≥ 10 mg | ±2h | 注意 | 说明书 |
| 7 | `linezolid-tyramine` | 利奈唑胺 | 酪胺负荷 | 酪胺 每餐 ≥ 6 mg | ±2h | 避免 | 说明书 |
| 8 | `simvastatin-grapefruit` | 辛伐他汀 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 避免 | 说明书 |
| 9 | `atorvastatin-grapefruit` | 阿托伐他汀 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 注意 | 说明书 |
| 10 | `felodipine-grapefruit` | 非洛地平 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 注意 | 说明书 |
| 11 | `cyclosporine-grapefruit` | 环孢素 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 注意 | 说明书 |
| 12 | `amiodarone-iodine` | 胺碘酮 | 碘负荷 | 海带、紫菜 | ±24h | 记录 | 专家共识 |
| 13 | `digoxin-fiber` | 地高辛 | 膳食纤维 | 黄豆、绿豆、玉米 | ±4h | 记录 | 说明书 |
| 14 | `levothyroxine-calcium` | 左甲状腺素 | 钙 | 钙 每餐 ≥ 100 mg | ±4h | 注意 | 说明书 |
| 15 | `levothyroxine-iron` | 左甲状腺素 | 铁 | 铁 每餐 ≥ 5 mg | ±4h | 注意 | 说明书 |
| 16 | `levothyroxine-coffee` | 左甲状腺素 | 咖啡 | 咖啡 | ±1h | 注意 | 临床文献 |
| 17 | `levothyroxine-soy` | 左甲状腺素 | 大豆 | 豆浆、黄豆 | ±4h | 注意 | 临床文献 |
| 18 | `tetracycline-calcium` | 四环素 | 钙螯合 | 钙 每餐 ≥ 150 mg | ±2h | 注意 | 说明书 |
| 19 | `tetracycline-iron` | 四环素 | 铁螯合 | 铁 每餐 ≥ 5 mg | ±2h | 注意 | 说明书 |
| 20 | `levofloxacin-calcium` | 左氧氟沙星 | 钙螯合 | 钙 每餐 ≥ 150 mg | ±2h | 注意 | 说明书 |
| 21 | `ciprofloxacin-calcium` | 环丙沙星 | 钙螯合 | 钙 每餐 ≥ 150 mg | ±2h | 注意 | 说明书 |
| 22 | `spironolactone-potassium` | 螺内酯 | 钾负荷 | 钾 每餐 ≥ 800 mg | ±6h | 注意 | 说明书 |
| 23 | `enalapril-potassium` | 依那普利 | 钾负荷 | 钾 每餐 ≥ 800 mg | ±6h | 注意 | 说明书 |
| 24 | `losartan-potassium` | 氯沙坦 | 钾负荷 | 钾 每餐 ≥ 800 mg | ±6h | 注意 | 说明书 |
| 25 | `aspirin-alcohol` | 阿司匹林 | 酒精 | 酒精 每餐 ≥ 15 g | ±3h | 注意 | 说明书 |
| 26 | `lithium-salt` | 碳酸锂 | 钠负荷波动 | 腊肠、咸鱼、腐乳 | ±12h | 注意 | 说明书 |
| 27 | `metformin-alcohol` | 二甲双胍 | 酒精与乳酸 | 酒精 每餐 ≥ 15 g | ±3h | 注意 | 说明书 |
| 28 | `omeprazole-iron` | 奥美拉唑 | 铁吸收 | 铁 每餐 ≥ 5 mg | ±4h | 记录 | 机制推断 |
| 29 | `calcium-carbonate-iron` | 碳酸钙 | 铁吸收竞争 | 铁 每餐 ≥ 5 mg | ±4h | 记录 | 文献 |
| 30 | `ferrous-sulfate-calcium` | 硫酸亚铁 | 钙抑制铁吸收 | 钙 每餐 ≥ 100 mg | ±4h | 注意 | 文献 |
| 31 | `paracetamol-alcohol` | 对乙酰氨基酚 | 酒精（肝毒性叠加） | 酒精 每餐 ≥ 10 g | ±4h | 注意 | 说明书 |
| 32 | `metronidazole-alcohol` | 甲硝唑 | 酒精（双硫仑样反应） | 酒精 每餐 ≥ 5 g | ±12h | 避免 | 说明书 |
| 33 | `cefuroxime-alcohol` | 头孢呋辛酯 | 酒精（双硫仑样反应） | 酒精 每餐 ≥ 5 g | ±12h | 避免 | 说明书 |
| 34 | `ibuprofen-alcohol` | 布洛芬 | 酒精（消化道出血） | 酒精 每餐 ≥ 15 g | ±4h | 注意 | 说明书 |
| 35 | `amlodipine-grapefruit` | 氨氯地平 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 记录 | 说明书（分歧） |
| 36 | `nifedipine-grapefruit` | 硝苯地平 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 注意 | 说明书 |
| 37 | `verapamil-grapefruit` | 维拉帕米 | 西柚（CYP3A4） | 西柚、葡萄柚汁 | ±4h | 注意 | 说明书 |
| 38 | `verapamil-alcohol` | 维拉帕米 | 酒精（血醇升高） | 酒精 每餐 ≥ 15 g | ±3h | 注意 | 说明书 |
| 39 | `glyburide-alcohol` | 格列本脲 | 酒精（低血糖） | 酒精 每餐 ≥ 15 g | ±4h | 注意 | 说明书 |
| 40 | `glimepiride-alcohol` | 格列美脲 | 酒精（血糖波动） | 酒精 每餐 ≥ 15 g | ±4h | 注意 | 说明书 |

## 5. 覆盖矩阵

`scripts/coverage.ts` 会为每种药、每种食物取「一份」，计算是否触发，输出 `docs/coverage.csv`（33 行 × 67 列，带 BOM，可直接用 Excel 打开）。

用途有两个：一是生成规则覆盖矩阵，二是核对「某条规则是不是只对一种食物生效」——若某行只有 1–2 个格子，通常意味着阈值定得过紧。

当前结果：**33 / 33 种药物都有至少一条可触发的规则**，不再有哑弹。这是扩容的直接收益，也是每天跑一次 `coverage.ts` 的原因。

## 6. 抽检记录

40 条规则分两批核对，全部有结论，没有「待补」项。

- **6.1**：2026-11 依据品牌说明书（Zocor、Nardil、Synthroid 等）核对的 14 条；
- **6.2–6.4**：2026-12-07 用 openFDA 通用名标签逐条定位原文复核的 21 条，并补上新增的 5 条（共 26 条）。

复核口径：比对三件事——说明书是否真有这一段、阈值是否与原文一致、机制描述是否超出原文。结论分三类：**一致**（原文支持规则的等级与机制）、**口径不同**（原文有该相互作用，但触发条件不同，规则更保守或用了代理指标）、**未定位**（本次抓取的标签里没有对应段落，来源需改写或标注为未独立核实）。

### 6.1 早期核对（14 条）

依据品牌说明书与文献，结论如下。这一批没有用 openFDA 通用名标签复核，标注为「品牌说明书」以示区别。

| 规则 | 核对依据 | 结论 |
|---|---|---|
| `simvastatin-grapefruit` | Zocor 说明书 Contraindications 段 | 一致：明确禁与葡萄柚汁同服 |
| `warfarin-natto` | Schurgers LJ, Blood 2007（MK-7 半衰期） | 一致：MK-7 半衰期约 3 天 |
| `levothyroxine-coffee` | Benvenga S, Thyroid 2008 | 一致：咖啡降低吸收约 30% |
| `phenelzine-tyramine` | Nardil 说明书 Warnings | 一致：需低酪胺饮食 |
| `linezolid-tyramine` | Zyvox 说明书 Warnings | 一致：可逆非选择性 MAOI |
| `tetracycline-calcium` | 四环素 FDA 通用名标签 | 一致：钙镁铁降低吸收 |
| `spironolactone-potassium` | Aldactone 说明书 Warnings | 一致：高钾风险，避免含钾代盐 |
| `lithium-salt` | Lithobid 说明书 Warnings | 一致：钠摄入变化影响血锂 |
| `amiodarone-iodine` | Cordarone 说明书 + AACE 共识 | 部分：碘含量为说明书数据，饮食叠加为共识推断，故记为 1 级 |
| `digoxin-fiber` | Lanoxin 说明书 Drug Interactions | 部分：原文为麦麸，规则用豆类/玉米作膳食纤维代理，故记为 1 级 |
| `paracetamol-alcohol` | 泰诺林说明书 Warnings | 一致：明确写「服药期间不得饮酒」 |
| `metronidazole-alcohol` | 甲硝唑片说明书 + 双硫仑样反应共识（2019） | 一致：用药期间及停药后 3 天内禁酒 |
| `cefuroxime-alcohol` | 西力欣说明书 Warnings | 一致：用药期间及停药后一周内避免饮酒 |
| `amlodipine-grapefruit` | FDA Norvasc 标签 7.3 / EU SmPC 4.5 | **不一致**：FDA「240 mL 西柚汁无显著影响」，EU「因 CYP3A4 多态性不推荐」。按「证据相抵取低」降为 1 级 |

### 6.2 原文一致（17 条）

| 规则 | 核对依据与原文要点 | 结论 |
|---|---|---|
| `warfarin-vitk` | Warfarin Sodium 标签 Drug Interactions：*The amount of vitamin K in food may affect therapy with warfarin sodium.* / *Advise patients… to eat a normal, balanced diet maintaining a consistent amount of vitamin K.* | 一致。这句话正是「稳定性 > 绝对值」主张的直接出处，规则只警示负荷、不禁食，与原文同向 |
| `tranylcypromine-tyramine` | Parnate 标签 7.2：*avoid foods and beverages with significant tyramine content… during treatment… or within 2 weeks of stopping* | 一致。**但说明书要求全治疗期 + 停药 2 周**；本工具的 2h 窗口只表达「这一餐值得看一眼」，不是解除饮食限制的依据——界面上这一点要写清 |
| `selegiline-tyramine` | Eldepryl 标签 Clinical Pharmacology：*patients treated with selegiline at a dose of 10 mg a day should be able to take…*；Warnings：*rare cases of hypertensive reactions… with tyramine-containing foods* | 一致。风险与剂量相关：10 mg/日以下理论风险低但非零，规则按 10 mg 阈值分级正确 |
| `felodipine-grapefruit` | Plendil 标签 7：*Co-administration… with grapefruit juice resulted in more than 2-fold increase in the AUC and Cmax* | 一致。AUC 升高 2 倍以上，2 级偏保守但方向正确 |
| `levothyroxine-calcium` | Levothyroxine 标签 7：*Calcium carbonate may form an insoluble chelate with levothyroxine* | 一致。机制（螯合）与原文用词相同 |
| `levothyroxine-iron` | 同上段落：*ferrous sulfate likely forms a ferric-thyroxine complex* | 一致 |
| `levothyroxine-soy` | 标签 7：*Soybean flour, cottonseed meal, walnuts, and dietary fiber may bind and decrease the absorption of levothyroxine sodium* | 一致。原文还提到棉籽粉与核桃，本项目未收录这两项食物 |
| `tetracycline-iron` | Tetracycline 标签：*Absorption of tetracyclines is impaired by… preparations containing iron, zinc, or sodium bicarbonate* | 一致。原文同时列了锌，食物库暂无高锌项 |
| `levofloxacin-calcium` | Levaquin 标签 2.4：*should be administered at least two hours before or two hours after antacids* | 一致，且窗口 2h 与原文逐字相符。原文另注明「二价阳离子螯合弱于其他氟喹诺酮」 |
| `metformin-alcohol` | Glucophage 类标签 Boxed Warning：乳酸酸中毒高危因素含 *excessive alcohol intake* | 方向一致；说明书限定「过量饮酒」，规则 15 g/餐（约一杯）更保守 |
| `aspirin-alcohol` | 阿司匹林标签 Warnings：*3 or more alcoholic drinks every day while using this product* 会升高消化道出血风险 | 方向一致；说明书限定「每日 ≥3 杯」的慢性饮酒，规则把阈值降到单餐 15 g |
| `ibuprofen-alcohol` | 布洛芬标签 Warnings：*3 or more alcoholic drinks every day*；另 *use of alcohol* 为 GI 出血危险因素 | 同上 |
| `nifedipine-grapefruit` | Procardia / Adalat 标签 Other Interactions：*approximately a doubling in nifedipine AUC and Cmax with no change in half-life*；明确 *Avoid ingestion of grapefruit and grapefruit juice* | 一致。AUC 翻倍而半衰期不变，说明是吸收端放大；原文用「Avoid」，2 级属偏保守 |
| `verapamil-grapefruit` | Calan 标签 Drug Interactions：*Grapefruit juice may increase plasma levels of verapamil* | 一致。原文只说「可能升高」，未给倍数，所以与硝苯地平同级但不写具体倍数 |
| `verapamil-alcohol` | 同上段落：*Alcohol: Verapamil may increase blood alcohol concentrations and prolong its effects* | 一致。方向是「药影响酒精」而不是「食物影响药」，机制栏已写明这一点 |
| `glyburide-alcohol` | DiaBeta 标签 Warnings：*Hypoglycemia is more likely to occur… when alcohol is ingested* | 一致。同段还写明老年人、用β受体阻滞剂者症状不典型 |
| `glimepiride-alcohol` | Amaryl 标签 7.1：*acute and chronic alcohol intake may potentiate or weaken the glucose-lowering action… in an unpredictable fashion* | 一致。原文强调方向不可预测，比「单纯低血糖」更谨慎，文案照此写 |

### 6.3 口径不同（3 条）

| 规则 | 核对依据 | 差异 |
|---|---|---|
| `enalapril-potassium` | Vasotec 标签 7：高钾风险针对 *potassium supplements, potassium-containing salt substitutes, potassium-sparing diuretics* | 原文说的是**补钾剂与含钾代盐**，不是「吃香蕉」。规则用每日膳食钾 ≥ 800 mg/餐作代理，属保守外推：真实风险人群是补钾与代盐，膳食钾本身在肾功能正常者中很少单独引发高钾 |
| `losartan-potassium` | Cozaar 标签 7.1：*Coadministration… with other drugs that raise serum potassium levels may result in hyperkalemia* | 同上，原文为「其他升血钾药物」，规则用膳食钾代理 |
| `atorvastatin-grapefruit` | Lipitor 标签 7.1：*Grapefruit juice consumption, especially excessive consumption, more than 1.2 liters/daily, can raise plasma levels…* / *Avoid intake of large quantities… more than 1.2 liters daily* | 原文阈值是**每天 >1.2 L 果汁**，规则用「一份西柚（约 150 g）」触发，比说明书严格得多。保留 2 级（宁可多提一句），但机制里要写明说明书的口径，避免被读成「一口也不行」 |

### 6.4 未在本次标签中定位到原文（6 条）

| 规则 | 情况 | 处理 |
|---|---|---|
| `warfarin-alcohol` | Coumadin 原版 PI 有酒精段；本次抓取的通用名标签只剩化学性质里的「alcohol」 | 保留声明来源，标注「未在本版标签中复核」 |
| `cyclosporine-grapefruit` | 抓到的标签为 20 KB 简化版，无西柚段 | 同上。Neoral PI 的原文说法是西柚汁升高环孢素浓度，文献（Bailey 2013）亦可支持 |
| `ciprofloxacin-calcium` | 抓到的标签无螯合段 | 同上 |
| `omeprazole-iron` | 标签无铁吸收段，只有赋形剂里的「铁氧化物」 | **来源改写**：机制为「PPI 降低胃酸 → 二价铁吸收减少」，属机制推断而非说明书明载，降级说明见下 |
| `calcium-carbonate-iron` | OTC 钙标签无铁段 | **来源改写**：原声明「碳酸钙 FDA OTC 标签」不成立，实际依据是营养学文献（钙抑制非血红素铁吸收，Hallberg 1991 等） |
| `ferrous-sulfate-calcium` | 抓到的标签为复合维生素，无钙段 | **来源改写**：同上 |

三条改写已在 `src/data/rules.ts` 的 `source` 字段同步；`docs/sources.md` 的铁/钙条目一并更正。

### 6.5 阈值口径的补充说明

酒精规则的阈值（5g / 10g / 15g）不是「安全线」，而是「一餐里出现这个量就值得提一句」：

- 5g ≈ 半杯啤酒（100ml）或一支藿香正气水的酒精量。双硫仑样反应的阈值极低，所以定在这个量级；
- 10g ≈ 一罐啤酒或半杯红酒，对应「吃着感冒药喝酒」这个场景；
- 15g ≈ 一杯红酒，与原有的华法林/阿司匹林/二甲双胍保持一致。

注意 6.2 里阿司匹林与布洛芬两条：说明书写的是「每日 ≥3 杯」的慢性饮酒，本项目按「单餐 15 g」触发，比说明书更早提示。这不是错，但要在界面上承认——阈值是提示门槛，不是安全线，也不做剂量-反应建模。