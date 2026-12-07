# 同服 CoDose · 餐药冲突检查器

把「今天这顿饭」和「正在吃的药」放进同一条时间轴，提前算出冲突。

现有用药工具大多只查「药和药」。这个项目查「药和饭」，并且用**剂量阈值**与**时间窗**给出可解释的风险，而不是一张静态忌口表。

> **在线试用**：<https://yzwang0209.github.io/codose/> — 打开就能用，无需安装。
> **第一次用？** 从 **[使用手册](docs/使用手册.md)** 开始，三分钟走完一遍。想在本地跑 → [从 GitHub 启动](#从-github-启动)。

![今日页](docs/screenshots/02-today.png)

---

## 它解决什么问题

晚上 6 点，给父亲准备晚饭。他每天吃华法林 3mg。今天想做一个菠菜豆腐汤，再切半个西柚。

打开同服，点「晚餐」，加入菠菜、豆腐、西柚：

- **菠菜 × 华法林 → 注意**：维生素 K 负荷 487µg，超过单餐参考值 350µg。文案不是「别吃」，而是「保持每天分量相近」。
- **西柚 × 辛伐他汀 → 避免**：呋喃香豆素抑制肠道 CYP3A4，血药浓度升高、肌病风险上升。
- 一周页会告诉你：近 7 天维生素 K 的 CV 是 0.45，还在稳定区间。

## 四条与常见工具不同的设计

1. **时间窗模型，不是禁忌表**
   同一种食物，距服药 1 小时和 8 小时风险不同。每条规则有 `windowHours`，窗口外按距离线性衰减，评分 `score = severity × (0.6 × min(E,1) + 0.4 × T)`。

2. **维生素 K：稳定性 > 绝对值**
   华法林最怕的不是「吃菠菜」，而是「这周吃、下周不吃」。系统算 7 天变异系数 CV 与「今日 / 基线」，给出「波动过大」而非「禁止食用」。非零记录不足 3 天时显示「记录不足，暂不评估」，不猜。

3. **剂量阈值，不是有 / 无**
   酪胺按 mg/餐 与 6mg 阈值比较；钙、铁按 mg/次 与吸收干扰阈值比较；西柚按「份」与 CYP3A4 抑制剂量比较。

4. **证据分级可见**
   每条规则标注 `说明书 / 临床文献 / 专家共识` 与出处原文。冲突抽屉里能看到「凭什么这么说」，也能看到 E、T、score 的完整算式。

## 三个模型

| 模型 | 作用 | 进入评分？ |
|---|---|---|
| **规则引擎**：时间窗 + 剂量阈值 | 算 E、T、score，给出记录 / 注意 / 避免 | 是 |
| **一室药代动力学**（`lib/pk.ts`） | 用说明书 t½ 与 Tmax 推算 C(t)/Cmax，审计每条规则的时间窗是否偏宽或偏窄 | 否，只做审计 |
| **IWPC 药物基因组学**（`lib/warfarin.ts`） | 用 VKORC1 / CYP2C9 / 年龄 / 身高 / 体重预测华法林周剂量，与当前方案比对 | 否，只做参考 |

后两个不塞进评分，是有意为之：PK 描述的是血药浓度，而"食物影响"发生在肠道或效应端，硬接会把模型误差当成风险；剂量参考是个体化给药问题，与"这顿饭会不会冲突"是两件事。三个模型各自独立、各自可验证，比揉成一个分数更诚实。

PK 审计结果见 [`docs/pk-validation.md`](docs/pk-validation.md)：16 条规则里 8 条由药物效应驱动、3 条由抑制剂效应驱动、5 条可做浓度审计且全部偏保守。

## 功能

| 页面 | 内容 |
|---|---|
| 今日 `#/` | 三栏布局：今日用药 / 时间轴 / 冲突列表。三栏在 1200px 以下折叠，移动端收进底部操作条 |
| 用药 `#/meds` | 搜索商品名/通用名/俗称添加；商品展开成成分；编辑、删除（二次确认）；显示关联规则与「含此成分的常见药」；华法林可看 IWPC 剂量参考 |
| 一周 `#/week` | 6 个营养素切换（维 K / 钾 / 钙 / 铁 / 酪胺 / 酒精）；7 日曲线 + 基线带、CV / spike、每日风险条 |
| 关于 `#/about` | 模型说明、数据来源、证据分级、40 条规则全表、免责声明 |

其他：`⌘K` / `Ctrl+K` 快速加药或加食物；`Esc` 关闭抽屉；冲突卡与时间轴食材联动高亮；`prefers-reduced-motion` 下动效归零。首次打开有 5 步引导（移动端 3 步），可跳过、只弹一次，页脚能重看。

打印：`Ctrl/Cmd + P` 输出一页 A4「今日用药与饮食建议」，样例见 [`docs/today-print.pdf`](docs/today-print.pdf)，排版见 [`docs/screenshots/11-print.png`](docs/screenshots/11-print.png)。

<details>
<summary><b>更多界面（含不同屏幕宽度）</b></summary>

| | |
|---|---|
| ![空状态](docs/screenshots/01-empty.png)<br>首次打开：一句引导 + 三个示例 | ![商品药搜索](docs/screenshots/06b-med-search.png)<br>搜「芬必得」直接命中商品 |
| ![成分展开](docs/screenshots/06c-med-product.png)<br>商品展开成成分，未收录的标灰 | ![感冒场景](docs/screenshots/10-cold-scenario.png)<br>结论标注「来自 感冒灵颗粒」 |
| ![钾趋势](docs/screenshots/05b-week-potassium.png)<br>一周页切到钾：曲线与阈值随营养素变 | ![关于页](docs/screenshots/07-about.png)<br>模型说明、规则全表、数据来源 |
| ![移动端](docs/screenshots/08-mobile.png)<br>390px：单栏 + 底部操作条 | ![平板](docs/screenshots/09-tablet.png)<br>768px：两栏折叠 |
| ![移动端引导](docs/screenshots/08b-tour-mobile.png)<br>移动端 3 步引导 | |

</details>

## 从 GitHub 启动

### 0. 准备

只需要装 **Node.js 20.19 或更高**（[nodejs.org](https://nodejs.org) 选 LTS 版）。装完验证：

```bash
node -v          # 应显示 v20.19.0 或更高
```

没有后端、数据库、账号，不需要装别的。

### 1. 拿到代码

```bash
git clone https://github.com/yzwang0209/codose.git
cd codose
```

没有 git 也行：在仓库页点 `Code → Download ZIP`，解压后进入 `codose` 文件夹。

> 后面所有命令都要在 `codose` 目录里跑——就是有 `package.json` 的那一层。

### 2. 安装依赖（只需一次）

```bash
npm install
```

几分钟，生成 `node_modules/`（约 160 MB，含截图脚本用的 Playwright，属正常）。

### 3. 启动

```bash
npm run dev
```

看到这两行就是成功了：

```
VITE v7.x  ready in 600 ms
➜  Local:   http://localhost:5178/
```

### 4. 打开页面

浏览器访问 **<http://localhost:5178>**。

首次打开是空页面，点右上角「示例 · 抗凝」立刻能看到效果；完整流程见 [使用手册](docs/使用手册.md)。

用完在终端按 `Ctrl + C` 停止。

### 卡住了？

| 现象 | 原因与解法 |
|---|---|
| `无法加载文件 ...npm.ps1，因为在此系统上禁止运行脚本` | PowerShell 默认禁止运行 `.ps1`。改用 `npm.cmd install` / `npm.cmd run dev`，或执行一次 `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`（可逆） |
| `npm 不是内部或外部命令` / `command not found` | Node 没装好，或装完没重开终端 |
| `Port 5178 is already in use` | 已有一个 dev server 在跑。关掉那个终端，或改 `vite.config.ts` 里的 `server.port` |
| 页面空白，或命令报找不到 `package.json` | 不在 `codose` 目录。`cd` 进到有 `package.json` 的那一层 |
| 安装很慢 / 超时 | 换镜像：`npm config set registry https://registry.npmmirror.com` |

### 生产构建

```bash
npm run build     # 类型检查 + 打包，产物在 dist/
npm run preview   # 在本地预览 dist/ 的效果
```

### 部署到 GitHub Pages（可选）

仓库自带 `.github/workflows/deploy.yml`。推到 GitHub 后，在 **Settings → Pages** 把 Source 设为 **GitHub Actions**，之后每次 push 到 `main` 会自动构建发布，地址为 `https://<用户名>.github.io/codose/`。

### 其它脚本

```bash
npm test                              # 101 个单元测试
npx vite-node scripts/coverage.ts     # 生成 docs/coverage.csv（33 × 67 规则覆盖矩阵）
npx vite-node scripts/scenarios.ts    # 跑 18 个评估情景
node scripts/shots.mjs                # 截图（需先 npm run dev）
```

## 规模

| 维度 | 数量 | 说明 |
|---|---|---|
| 药物成分 | 33 | 抗凝、MAOI、他汀、钙通道阻滞剂、抗心律失常、甲状腺、抗菌、降糖、解热镇痛等；每种都带常见商品名（`aliases`），搜「芬必得」「优甲乐」「拜新同」「优降糖」都能命中 |
| 常见商品药 | 25 | 感冒灵、泰诺、白加黑、新康泰克、散利痛、维 C 银翘片、芬必得、藿香正气水、复方甘草片、拜阿司匹林、络活喜、拜新同、优降糖、亚莫利…… 选中后展开成一条条成分 |
| 食物 | 67 | 12 个分组（含谷薯、菌菇）；每 100g 可食部 8 个字段 |
| 规则 | 40 | 13 个规则族；覆盖 33/33 种药物，无哑弹 |

> 食物分 12 组。其中米饭、馒头、面条、白粥等主食是后补的——主食的维生素 K 接近 0，但对钾、铁是日积月累的来源；缺了它，用户记不全一餐饭，「按日聚合 → 趋势判断」这条链路就失真了。见 `docs/data-model.md`。

### 为什么要「商品药」这一层

用户手里是药盒（「感冒灵颗粒」），系统判断靠的是成分（「对乙酰氨基酚」）。这一步翻译如果断了，后面规则算得再准也没有输入。搜「感冒灵」→ 看到「含 4 种成分」→ 展开成 1 条可评估的用药 + 3 条标注为「未收录」，同时今日页的结论会标「来自 感冒灵颗粒」。

反向也成立：查到「对乙酰氨基酚」，能看到含它的 8 种常见药。

## 目录

```
src/
├─ data/        drugs.ts(33) · products.ts(25) · foods.ts(67) · rules.ts(40)
├─ lib/         types · evaluate(规则引擎) · nutrientSeries(波动统计) · vitaminK(稳定性文案)
│               search(商品/通用名统一搜索) · onboarding(引导步骤与迁移) · time · store · router
├─ components/  DayTimeline · MealCard · DoseNode · ConflictCard · EvidenceDrawer
│               FoodPicker · NutrientBars · StabilityChart · RiskSummary · CommandPalette
│               Onboarding · WarfarinDose · ErrorBoundary · art(手绘插画) · icons
└─ pages/       Today · Meds · Week · About
tests/          evaluate(38) · search(9) · onboarding(7) · pk(13) · warfarin(11)
                store(14) · router(6) · consistency(3)，共 101
docs/           使用手册 · architecture · data-model · rules · sources · scenarios
                onboarding(引导设计) · pk-validation(PK 审计) · sensitivity(敏感性)
                maintenance-notes(维护注意点) · coverage.csv · screenshots · today-print.pdf
scripts/        coverage.ts · scenarios.ts · pk-validate.ts · sensitivity.ts
                smoke.mjs · shots.mjs
                print.mjs · onboarding-shots.mjs
```

## 数据来源

- **营养成分**：USDA FoodData Central（公有领域）与《中国食物成分表》第 6 版（只引用数值并标注出处）。
- **酪胺**：公开的食品酪胺测定文献，发酵类取中位值，界面标注「区间波动大」。
- **药品**：FDA 说明书 / DailyMed 原文；机制与警告以说明书为准。
- **文献**：西柚—CYP3A4、咖啡—左甲状腺素、纳豆 MK-7 等定量结论。

缺失的营养素一律写 `null`，界面显示「未收录」，**不用 0 代替**；含缺失值的计算结果会标 `*`。

## 隐私

纯前端，无后端、无账号、无数据库、无任何运行时上传。用药与饮食记录存在浏览器 localStorage（键名 `codose.v1`），页脚可一键清空。

## 免责声明

> 本工具仅用于健康教育，不构成医疗建议，不能替代医生或药师。请勿据此自行停药、换药或调整剂量。

## License

MIT
