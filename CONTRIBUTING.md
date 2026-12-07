# 贡献指南

这个项目是课程作品，但按可维护的开源项目来要求自己。改动前先读 `docs/architecture.md` 与 `docs/data-model.md`。

## 本地开发

```bash
npm install
npm run dev        # http://localhost:5178
npm test           # 101 个单元测试
npm run build      # 类型检查 + 打包
```

改完必须同时通过 `npm test` 与 `npm run build`。改了数据（药物 / 食物 / 规则）时，再跑一次：

```bash
npx vite-node scripts/coverage.ts      # 覆盖矩阵 docs/coverage.csv
npx vite-node scripts/scenarios.ts     # 18 条情景
npx vite-node scripts/pk-validate.ts   # PK 窗口审计 docs/pk-validation.md
```

## 加一条规则

1. 在 `src/data/rules.ts` 追加对象，必须写全 `mechanism`、`advice`、`evidence`、`source`。
2. `source` 要能追溯到说明书章节或文献；只写「文献表明」不算。
3. 阈值必须给出处，不能凭感觉；有分歧时按「证据相抵取低」处理，并在 `docs/rules.md` 的核对表里写明。
4. 在 `docs/rules.md` 的规则表与来源核对表各补一行。
5. 跑 `scenarios.ts`，若新增规则改变了既有情景的结论，更新预期并说明理由。

## 加一种药物

- 用**通用名**作 `name`，商品名放 `aliases`（可多个）。
- `halfLifeHours` 与 `tmaxHours` 只填说明书能查到的值；查不到就不填，PK 审计会自动跳过。
- 复方制剂不要塞进 `Drug`，放 `src/data/products.ts`，一个商品对应多条成分。

## 加一种食物

- 每 100g 可食部，8 个字段；查不到的写 `null`，**禁止用 0 代替**。
- `source` 写清 USDA 条目名或《中国食物成分表》表号。
- `portion` 至少给一份常用份量，用于「份数」换算。

## 提交

- 一个提交只做一件事，信息用中文写清「改了什么、为什么」。
- 不提交 `node_modules/`、`dist/`、`.env`。
- PR 描述里贴出改动的验证方式（跑了哪些命令、结果如何）。

## 报告问题

请说明：浏览器与版本、操作步骤、预期与实际结果。涉及数据错误时，附上说明书或文献出处——这比「感觉不对」有用得多。
