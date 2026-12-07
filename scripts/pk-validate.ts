/**
 * PK 窗口审计：把「规则时间窗」与「药物浓度降到峰值 20% 的时点」放在一起对照。
 * 输出 docs/pk-validation.md，供论文方法章引用。
 *
 * 运行：npx vite-node scripts/pk-validate.ts
 */
import { writeFileSync } from 'node:fs'
import { DRUGS } from '../src/data/drugs'
import { RULES } from '../src/data/rules'
import { auditWindow, profileOf, steadyStateTroughRatio, timeToFraction } from '../src/lib/pk'

const rows: string[] = []
const verdictCount = { conservative: 0, comparable: 0, tight: 0, inhibitor: 0, effect: 0 }
const byDrug = new Map<string, { name: string; t12: number; tmax: number; t20: number; trough24: number }>()

for (const drug of DRUGS) {
  const profile = profileOf(drug)
  if (!profile) continue
  const t20 = timeToFraction(profile, 0.2)
  if (t20 === null) continue
  byDrug.set(drug.id, {
    name: drug.name,
    t12: profile.halfLifeHours,
    tmax: profile.tmaxHours,
    t20,
    trough24: steadyStateTroughRatio(profile, 24),
  })
}

for (const rule of RULES) {
  const info = byDrug.get(rule.drugId)
  if (!info) continue
  const audit = auditWindow(
    { halfLifeHours: info.t12, tmaxHours: info.tmax },
    rule.windowHours,
  )
  // 审计是否适用由规则上的 driving 字段显式声明，不再用 t20 阈值去猜：
  //   concentration：窗口应落在药物尚未清除的时间段内，可做浓度审计
  //   effect：窗口由药理效应持续时间决定，药物浓度不清零
  //   inhibitor：窗口由抑制剂（如呋喃香豆素）的酶抑制持续时间决定
  const kind = rule.driving
  if (kind === 'concentration') verdictCount[audit.verdict]++
  else verdictCount[kind]++
  const label =
    kind === 'inhibitor'
      ? '抑制剂效应驱动（不适用药物 PK）'
      : kind === 'effect'
        ? '效应驱动（浓度不清零）'
        : audit.verdict === 'conservative'
          ? '偏保守（窗口短于药物清除）'
          : audit.verdict === 'tight'
            ? '偏窄（药物已清除仍报警）'
            : '量级相当'
  rows.push(
    `| ${info.name} | ${rule.topic} | ${rule.windowHours} | ${info.t20.toFixed(1)} | ${(
      audit.ratio ?? 0
    ).toFixed(2)} | ${label} |`,
  )
}

const drugRows = [...byDrug.values()]
  .sort((a, b) => b.t20 - a.t20)
  .map(
    (d) =>
      `| ${d.name} | ${d.t12} | ${d.tmax} | ${d.t20.toFixed(1)} | ${d.trough24.toFixed(2)} |`,
  )

const md = `# PK 窗口审计

> 由 \`scripts/pk-validate.ts\` 生成，请勿手改。模型定义见 \`src/lib/pk.ts\` 与 \`docs/architecture.md\`。

## 1. 方法

一室一级吸收模型：\`C(t) = ka/(ka−ke) · (e^(−ke·t) − e^(−ka·t))\`，其中 \`ke = ln2/t½\`，
\`ka\` 由说明书达峰时间 \`Tmax\` 反解。归一化后求「浓度降到峰值 20%」的时点 \`t20\`，
再与每条规则声明的时间窗比较：窗口 < 0.6·t20 记为偏保守，> 1.4·t20 记为偏窄。

## 2. 药物参数与清除时点

| 药物 | t½ (h) | Tmax (h) | t20 (h) | 24h 谷/峰 |
|---|---|---|---|---|
${drugRows.join('\n')}

## 3. 逐条规则审计

| 药物 | 规则 | 规则窗 (h) | t20 (h) | 窗/t20 | 判定 |
|---|---|---|---|---|---|
${rows.join('\n')}

## 4. 结论

- 审计规则 ${rows.length} 条：可做 PK 审计 ${verdictCount.conservative + verdictCount.comparable + verdictCount.tight} 条（偏保守 ${verdictCount.conservative}、量级相当 ${verdictCount.comparable}、偏窄 ${verdictCount.tight}），抑制剂效应驱动 ${verdictCount.inhibitor} 条，药物效应驱动 ${verdictCount.effect} 条。
- 「偏保守」表示规则在药物尚未清除完时就不再报警，属漏报倾向；这是本项目有意的取舍——宁可少报，也不把已经代谢完的食物说成危险。
- 「偏窄」若出现，说明窗口长于药物清除时点，需要回到说明书核对是否由**效应持续时间**（而非血药浓度）决定，例如华法林与维生素 K 的相互作用并不由华法林浓度主导。
- 24h 谷/峰比用于说明长半衰期药物无法靠「错开几小时」规避相互作用：华法林 24h 后仍有约 66% 的峰浓度。
`

writeFileSync('docs/pk-validation.md', md, 'utf8')
console.log(`已写入 docs/pk-validation.md：${rows.length} 条规则 / ${byDrug.size} 种药物`)
console.log('审计分布：', verdictCount)
