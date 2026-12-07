# 首次启动引导 · 设计与实现

> 桌面 5 步、移动 3 步，可跳过、只弹一次，页脚可重看。
> 文件：`src/lib/onboarding.ts` · `src/components/Onboarding.tsx` · `src/styles/app.css`（`.tour*`）· `src/App.tsx`（触发）· `public/onboarding/`（配图）

## 1. 为什么需要引导

首页有三处引导：一句「先加一种药，再安排今天的饭」、三个示例按钮、以及空状态插画。新人点一下示例就能看到效果，学习成本本身不高。真正没说清的是三件事：

1. **三个页面各自负责什么**——今日看冲突、用药管方案、一周看趋势；
2. **为什么"有药没饭"什么都不显示**——这是最容易被误判成"坏了"的地方；
3. **隐藏功能**——`⌘K`、打印、数据只存本机。

所以引导的价值不在"教点击"，而在**一次性建立心智模型**。这也决定了它应该是 5 步以内、30 秒走完，而不是 8 步的产品导览。

## 2. 关键取舍：静态高亮图，而不是运行时 spotlight

纯文字说明"去哪儿点"等于把说明书搬进了弹窗，用户看到的还是字，价值有限。

采用的方案是**真实界面截图 + 挖洞遮罩**：目标区域亮、其余压暗，配一句话说明。图负责"长什么样、在哪"，文字只说"为什么"。

| 方案 | 直观度 | 成本 | 风险 |
|---|---|---|---|
| 纯文字卡片 | 低 | 0 | 弹窗版说明书，没有存在价值 |
| **静态高亮图（采用）** | 高 | 低：脚本一次生成 8 张，共约 600 KB | 界面改版要重跑 `scripts/onboarding-shots.mjs` |
| 运行时 spotlight | 最高 | 高 | 每个断点都要测 DOM `getBoundingClientRect`、监听 resize/scroll；900px 以下三栏折叠成单栏、移动端换成底部操作条，改一处布局就得重调 |

> 静态图的关键细节：整页 1440 缩到卡片 480 只剩 1/3，字会糊。所以桌面按「以目标为中心的 720×720 取景窗口」截，缩到 480 只缩 0.67 倍，目标仍清晰。

> 如果后期改成运行时 spotlight，重点不在组件改造，而在每个断点重新测量目标位置；静态图方案下界面改版只需重跑 `scripts/onboarding-shots.mjs`。

## 3. 触发条件与首次启动判定

### 3.1 判定依据

**不能**用 `regimens.length === 0` 判断首次启动——用户清空数据后同样是空，会被反复弹。

用独立的持久化标记：

```ts
// src/lib/types.ts 或 store 内定义
export interface OnboardingState {
  /** 完成或跳过的时间；null = 从未看过 */
  seenAt: string | null
  /** 结束方式，用于区分"看完"与"跳过" */
  outcome: 'done' | 'skipped' | null
}
```

### 3.2 触发条件（四条同时成立才弹）

1. `onboarding.seenAt === null`
2. 当前路由是 `today`（hash 为 `#/` 或空）
3. 没有任何浮层已打开（抽屉 / 选择器 / 快速添加 / 引导本身）
4. 本次会话还没有尝试过（`tourAttempted` ref）

第 2 条的原因：用户可能通过 `#/week` 深链接进入，此时弹教程会与页面内容抢注意力；等他回到今日页再弹更自然。

第 4 条的原因：用户按 Esc 跳过时如果持久化失败（隐私模式），不应该立刻又弹一次。

### 3.3 触发时机

首屏渲染后延迟 500ms 再弹，让插画与时间轴的入场动画先跑完。

**这里踩过一个坑**：最初把 `setTimeout` 的清理写在 effect 的 `return` 里，结果在 React StrictMode 下引导永远不弹——StrictMode 会把 effect 跑两遍（mount → cleanup → mount），第二遍执行前的 cleanup 把第一遍设的 timer 取消了。

```ts
// 错：cleanup 会取消真正要弹的那次
useEffect(() => {
  const t = setTimeout(openTour, 500)
  return () => clearTimeout(t)   // StrictMode 第二次 mount 前会调用它
}, [...])

// 对：用 ref 守卫，不依赖 cleanup
if (!should || tourTimer.current !== null) return
tourAttempted.current = true
tourTimer.current = setTimeout(() => { tourTimer.current = null; openTour() }, 500)
```

生产构建没有 StrictMode 双调用，所以这个 bug 只在 `npm run dev` 下暴露——如果只测构建产物，会漏掉。

## 4. 步骤设计

### 4.1 桌面（≥ 900px）：5 步

| # | 标题 | 配图 | 正文 |
|---|---|---|---|
| 1 | 你会看到这样的提示 | `04-finding.png` | 红色「避免」优先级最高，黄色「注意」调整时间就能避开 |
| 2 | 先加一种药 | `01-nav.png` | 点顶部「用药」，搜药盒上的名字，感冒灵、芬必得、优甲乐都认得 |
| 3 | 再记今天吃了什么 | `03-timeline.png` | 在时间轴上加餐次和食物，份量选「半碗」「一把」就够 |
| 4 | 点开卡片能看到依据 | `05-drawer.png` | 机制、算式、出处原文都在抽屉里，评分可复算 |
| 5 | 以后在「用药」页管理 | `02-medlist.png` | 改剂量、加时间、删药都在那；页脚有「重看引导」 |

### 4.2 移动（< 900px）：3 步

移动端是单栏，冲突区在文档 2300px 处（约 3 屏）。所以只讲三件事：

| # | 标题 | 配图 | 正文 |
|---|---|---|---|
| 1 | 底部这条能直达冲突 | `m1-mobilebar.png` | 点「看冲突」直接跳过去，「加一餐」立刻开始记录 |
| 2 | 药在「用药」页加 | `m3-search.png` | 输药盒上的名字，比记通用名容易 |
| 3 | 记饭就在「加一餐」 | 图标（无图） | 数据只存在这台手机，不上传 |

> 第 3 步故意不配图：移动端时间轴高达 1184px，取景窗口会超出视口截不出来。用图标收尾比硬塞一张看不懂的图好。

### 4.3 步骤数据结构

步骤与组件分离，改文案不用碰 JSX：

```ts
// src/lib/onboarding.ts
export interface TourStep {
  id: string
  title: string
  body: string
  /** public/onboarding/ 下的文件名 */
  image?: string
  /** 没有合适截图时用图标收尾 */
  glyph?: 'utensils'
  /** 目标在画面顶部时，用 top 避免被 4:3 裁切切掉 */
  focus?: 'top' | 'center'
}

export const TOUR_DESKTOP: TourStep[] = [/* §4.1 */]
export const TOUR_MOBILE: TourStep[] = [/* §4.2 */]
```

配图由 `scripts/onboarding-shots.mjs` 生成：注入一个 `box-shadow` 挖洞遮罩，再按「以目标为中心」取景截图。界面改版后重跑一次即可。

## 5. 交互逻辑

### 5.1 控件

- 右下：`下一步`（最后一步变 `开始使用`）
- 左侧：`跳过`（全程可见）
- 中间：`上一步`（第 1 步禁用）
- 进度：圆点 + `2 / 5` 计数

### 5.2 键盘

| 键 | 行为 |
|---|---|
| `→` | 下一步（最后一步 = 完成） |
| `←` | 上一步 |
| `Esc` | 跳过 |
| `Enter` | 触发当前聚焦的按钮（浏览器原生行为，不额外绑定） |
| `Tab` / `Shift+Tab` | 在卡片内循环，不跑到背后的页面 |

`Esc` 的优先级：引导监听的是 capture 阶段并 `stopPropagation`，所以不会触发 `closeDrawer / closePicker / setPalette`。`App.tsx` 的全局 keydown 里另有一道 `if (tourOpen) return` 兜底。

### 5.3 焦点

- 打开时焦点落在「下一步」（60ms 后，等动画开始）
- 卡片 `role="dialog" aria-modal="true" aria-labelledby`，标题带 `aria-live="polite"`
- 关闭后焦点回到 `document.body`——引导是自动弹出的，没有「触发元素」可以归还
- 打开期间锁 `body` 滚动，关闭时恢复原来的 `overflow` 值

### 5.4 不做的事

- 不自动切路由。第 2–4 步只是"告诉你去哪"，用户看完再自己点——自动跳转会让教程变成"被绑架"。
- 不在引导里内嵌表单。想试第 2 步可以直接跳过，在真实页面里操作。

## 6. 持久化

### 6.1 存储位置

放进现有的 `codose.v1`（zustand persist），**不另开 key**：

```ts
// store 状态
onboarding: OnboardingState

// 写入
finishOnboarding: (outcome: 'done' | 'skipped') =>
  set((s) => ({
    onboarding: { seenAt: new Date().toISOString(), outcome },
    savedAt: new Date().toISOString(),
  }))

// 重看
replayOnboarding: () =>
  set((s) => ({ onboarding: { ...s.onboarding, seenAt: null } }))
```

`partialize` 增加 `onboarding` 一项。

**当前步骤（step）不落盘**，放 `lib/ui.ts` 内存状态：

```ts
tour: { open: boolean; step: number }
openTour: () => void
nextStep: () => void
prevStep: () => void
skipTour: () => void
```

理由：中途关浏览器的概率极低，而"从第 3 步继续"对已经忘了上下文的用户更困惑。重来 5 步只要 30 秒。

### 6.2 版本迁移

现有 `version: 1`。新增字段后升到 `2`：

```ts
version: 2,
migrate: (persisted, version) => {
  const next = { ...(persisted as object) } as Record<string, unknown>
  if (version < 2) {
    // 老用户已经在用，视为看过，不再打扰
    next.onboarding = { seenAt: new Date().toISOString(), outcome: 'done' }
  }
  return next
}
```

> 关键决定：**老用户迁移时视为已完成**。他们不需要教程；只有"从未见过这个界面"的新访客才值得被打断。

### 6.3 与其他操作的关系

| 操作 | 对 onboarding 的影响 |
|---|---|
| `reset()` 清空本机数据 | 一并重置为 `seenAt: null`，下次打开重新引导（符合"清空"语义） |
| 载入示例 | 不变。引导在载入前就该结束或跳过了 |
| 重看引导（入口见 §7.3） | `replayOnboarding()` 只把 `seenAt` 置空、保留 `outcome`，然后 `openTour()` |

## 7. 技术实现

### 7.1 文件

```
src/lib/onboarding.ts           步骤定义 + shouldShowTour + migratePersisted（约 120 行）
src/lib/ui.ts                   tour: { open, step } 与四个 action（约 15 行）
src/lib/store.ts                onboarding 字段 + finish/replay + partialize + migrate（约 30 行）
src/lib/types.ts                OnboardingState（约 12 行）
src/components/Onboarding.tsx   卡片：断点切换、焦点陷阱、键盘、滚动锁（约 200 行）
src/styles/app.css              .tour* 样式（约 170 行）
src/App.tsx                     触发条件 + Esc 让位 + 页脚「重看引导」（约 30 行）
public/onboarding/*.png         8 张配图（约 600 KB）
scripts/onboarding-shots.mjs    配图生成脚本
tests/onboarding.test.ts        7 个用例
```

### 7.2 关键实现点

组件内的三个 effect 各自独立，避免相互干扰：

1. **滚动锁 + 初始焦点**：只在 `open` 变化时跑，恢复时把 `body.style.overflow` 还原成进来之前的值（不是硬设为 `''`，否则会冲掉别的浮层设置的锁）。
2. **键盘**：用 `capture: true` 监听 `Escape / ArrowLeft / ArrowRight`。`Enter` 不绑定——焦点在「下一步」上时浏览器自会触发点击，重复绑定会导致一次按键走两步。
3. **焦点陷阱**：只拦 `Tab`，在首尾两个可聚焦元素之间循环。用 `querySelectorAll` 每次实时取，因为按钮的 `disabled` 状态会变。

层级：`.tour__scrim` 用 `z-index: 65`，卡片 `66`。现有层级是 `topbar 40 < scrim 60 < palette/drawer 61 < toast 70`——引导要盖住抽屉，但不能盖住 Toast。

### 7.3 重看入口

目前只放了页脚：「清空本机数据」旁一个 `重看引导`（`btn--quiet btn--sm`）。

不放在顶部导航——导航里已有 4 项，再加会挤。`About` 页也可以放一处，但页脚已经够用。

### 7.4 样式要点

- 遮罩 `rgba(27,36,32,.42)` + `backdrop-filter: blur(3px)`，比抽屉深一档，明确"这是打断"
- 卡片 `width: min(480px, calc(100vw - 32px))`，`--r-card` 圆角，`shadow-float`
- 图片区 `aspect-ratio: 4 / 3`（移动端 5 / 4），`object-fit: cover`。**这个比例会裁掉上下部分**，所以 `TourStep.focus` 用来指定取景位置——`01-nav` 的高亮在页面顶部，必须用 `top`，否则会被切掉
- 移动端用 `max-height: calc(100dvh - 48px)`，不用 `100vh`（地址栏一收一放就溢出）
- ≤380px 直接隐藏图片区，优先保证文字与按钮
- `prefers-reduced-motion` 下动画归零；`@media print` 隐藏整个引导层

## 8. 边界情况

| 场景 | 处理 |
|---|---|
| 用户从 `#/week` 深链接进来 | 不弹；等路由回到 `today` 时再判断 |
| 引导打开时按 `⌘K` | 卡片在最上层，`App` 的全局 keydown 有 `if (tourOpen) return`，快速添加不会打开 |
| 引导打开时点导航 | 被遮罩挡住，点不到。不做"自动关闭"——避免用户误以为点了但没生效 |
| 引导中途刷新页面 | 从第 1 步重新开始（step 不落盘）。可接受：5 步 30 秒 |
| 多标签页同时打开 | 不做同步。A 标签完成引导后，B 标签仍显示——刷新即消失。理由：`persist` 不监听 `storage` 事件，加同步要处理并发写入覆盖，收益不划算 |
| Safari 隐私模式 / localStorage 不可用 | `createJSONStorage` 内部会 catch 并降级为内存存储，引导每次打开都弹。不报错、不白屏 |
| 屏幕极小（360px） | 图片区隐藏，正文 13px，按钮 `flex-wrap` |
| 系统偏好减少动效 | 所有过渡 0ms |
| 屏幕阅读器 | `role="dialog"` + `aria-modal` + `aria-labelledby` + 标题 `aria-live` |
| 引导期间要打印 | 打印样式隐藏引导层 |
| 已有数据的老用户升级 | `migrate` 视为已完成，不弹 |
| 刚清空数据 | `reset()` 重置 onboarding，下次打开会再弹一次 |
| **React StrictMode** | effect 会跑两遍，第二遍执行前的 cleanup 会取消第一遍设的 timer。**不要用 cleanup 取消定时器**，改用 ref 守卫（§3.3） |
| **窗口跨断点缩放** | 桌面 5 步 → 移动 3 步，`step` 可能越界。组件里用 `Math.min(rawStep, steps.length - 1)` 兜底 |
| **截图脚本自己被引导挡住** | 引导会自动弹出，遮罩拦截点击。`scripts/onboarding-shots.mjs` 里先点「跳过」再操作 |

## 9. 实现规模与验收

| 项 | 实际 |
|---|---|
| `onboarding.ts`（步骤 + 判定 + 迁移） | 150 行 |
| `Onboarding.tsx` | 200 行 |
| store / ui / types 改动 | 约 60 行 |
| CSS | 180 行 |
| 配图脚本 + 8 张图 | 160 行脚本 / 约 600 KB |
| 测试 | 7 条（`tests/onboarding.test.ts`） |

**验收结果**

| 项 | 结果 |
|---|---|
| 全新浏览器打开 → 弹出第 1 步 | ✓ 标题「你会看到这样的提示」 |
| 配图加载 | ✓ 桌面 720×720、移动 390×390 |
| 走完 5 步 → 存储 `outcome: 'done'` | ✓ |
| 刷新不再弹 | ✓ |
| 「重看引导」能重新打开 | ✓ |
| `Esc` 跳过 → 存储 `outcome: 'skipped'` | ✓ |
| `←` / `→` 切换 | ✓ 1/5 ↔ 2/5 |
| 引导时 `⌘K` 不打开快速添加 | ✓ |
| Tab 焦点留在卡片内 | ✓ |
| 移动端自动切成 3 步 | ✓ |
| 360px 极窄屏隐藏配图区 | ✓ 卡片正文完整、按钮不换行溢出 |
| 单元测试 | ✓ 99 个全过（引导 7 个） |
| 构建 & 无 console error | ✓ |

## 10. 设计边界

引导克制在 5 步以内，并且只弹一次。原因是：第一次打开时它省掉"解释这是什么"的时间，但长期使用时价值衰减很快——所以"可跳过 + 只弹一次 + 能重看"三条必须同时成立，否则引导本身就是负担。

不做的三件事：分角色分支（"我是患者 / 我是家属"）、进度条式强制完成、跳过时二次确认。这些都会把 30 秒的轻引导变成一道关卡。
