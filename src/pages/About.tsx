import { useMemo } from 'react'
import { ExternalLink, Github, ShieldCheck } from 'lucide-react'
import { DRUGS, DRUG_BY_ID } from '../data/drugs'
import { FOODS, FOOD_BY_ID, FOOD_GROUPS } from '../data/foods'
import { PRODUCTS } from '../data/products'
import { RULES } from '../data/rules'
import { EVIDENCE_LABEL, NUTRIENT_META } from '../lib/format'
import { CV_LIMIT, MIN_SAMPLE_DAYS, SPIKE_LIMIT } from '../lib/vitaminK'
import { Disclaimer } from '../components/Disclaimer'
import { HeroAbout, SectionBadge } from '../components/art'
import { EVIDENCE_ICON } from '../components/icons'

const SOURCES = [
  {
    kind: '营养成分',
    name: 'USDA FoodData Central',
    use: '维生素 K、钾、钙、铁、咖啡因、酒精；公有领域',
  },
  {
    kind: '营养成分',
    name: '《中国食物成分表》第 6 版',
    use: '中式食物的矿物质与部分维生素值；只引用数值并标出处',
  },
  {
    kind: '酪胺',
    name: '公开酪胺测定文献',
    use: '发酵豆制品、陈年奶酪、腌腊类的每 100g 酪胺中位值',
  },
  {
    kind: '药品',
    name: 'FDA 说明书 / DailyMed',
    use: '机制、警告原句、剂量与间隔要求',
  },
  {
    kind: '文献',
    name: '临床药理学文献',
    use: '西柚—CYP3A4、咖啡—左甲状腺素、纳豆 MK-7 等定量结论',
  },
]

export function AboutPage() {
  const stats = useMemo(
    () => ({
      drugs: DRUGS.length,
      products: PRODUCTS.length,
      foods: FOODS.length,
      rules: RULES.length,
    }),
    [],
  )

  return (
    <div className="page">
      <header className="pagehead">
        <div>
          <div className="pagehead__meta">
            <span className="sec-label">关于 · ABOUT</span>
            <span className="tag tag--soft">MIT License</span>
            <span className="tag tag--soft">纯前端 · 本地优先</span>
          </div>
          <h1 className="pagehead__title">
            一个查「药和饭」的<em>小工具。</em>
          </h1>
          <p className="pagehead__sub">
            现有用药工具大多只查药与药。这个项目把「今天这顿饭」和「正在吃的药」放进同一条时间轴，
            用剂量阈值与时间窗给出可解释的风险，而不是一张静态忌口表。
          </p>
        </div>
        <HeroAbout className="pagehead__hero" />
      </header>

      <div className="about">
        <div className="prose">
          <h2 id="why">为什么做这个</h2>
          <p>
            家里有长期服药的老人时，最难回答的问题往往不是「这个药能不能吃」，而是
            「今天晚上这碗菠菜豆腐汤，和他早上吃的华法林，要不要紧」。
            药盒上的说明书不会告诉你答案，搜索出来的又是一张「忌口清单」——把「少吃」变成「别吃」，
            最后老人什么都不敢吃。
          </p>
          <p>
            同服想做的只有三件事：把时间关系摆出来、把剂量说清楚、把依据给你看。
            它不判断你该不该吃药，也不替你改剂量。
          </p>

          <h2 id="model">它怎么判断</h2>
          <p>
            每条规则都有三个参数：严重度 <span className="mono">severity</span>（1 记录 / 2 注意 / 3 避免）、
            关联时间窗 <span className="mono">windowHours</span>、以及触发阈值。
            评分同时考虑「吃了多少」与「离服药多久」：
          </p>
          <ul>
            <li>
              <span className="mono">E = clamp(摄入 / 阈值, 0, 1.5)</span>：剂量暴露，一餐达到阈值即为 1.0。
            </li>
            <li>
              <span className="mono">T = 1</span>（窗口内）或线性衰减到 0：时序暴露，窗口外的冲突会降权。
            </li>
            <li>
              <span className="mono">score = severity × (0.6 × min(E,1) + 0.4 × T)</span>，≥2.4 判「避免」，≥1.4 判「注意」。
            </li>
          </ul>
          <p>
            这套算法有个刻意的结果：单条 2 级规则最高只能到 2.0 分，永远不会变成「避免」。
            只有机制明确、说明书级别证据的 3 级规则才可能到达红色区域——避免满屏都是红色。
          </p>
          <p>
            另外两个模型<strong>不参与评分</strong>，但能在界面上看到：
            「一室药代动力学」用说明书的半衰期与达峰时间推算血药浓度，检查每条规则的时间窗是偏宽还是偏窄
            ——证据抽屉里那句「浓度降到峰值 20% 约需 X 小时」就是它算的；
            「IWPC 2009」用 VKORC1、CYP2C9、年龄与体重估算华法林维持剂量，在用药页给参考并与当前方案比对。
            两者都不构成处方，前者不进入评分，后者不替代 INR 监测。
          </p>

          <h2 id="vitk">维生素 K：稳定性 &gt; 绝对值</h2>
          <p>
            华法林抑制维生素 K 依赖的凝血因子。摄入量长期稳定时，医生能靠 INR 把剂量调到合适区间；
            真正危险的是「这周天天菠菜、下周一口不碰」。
          </p>
          <ul>
            <li>每日摄入 = Σ（克数 / 100）× 每 100g 维生素 K 含量。</li>
            <li>基线 = 最近 7 天非零摄入的中位数；CV = 标准差 / 均值（含 0 值）。</li>
            <li>CV &gt; {CV_LIMIT} 或 今日/基线 &gt; {SPIKE_LIMIT} 判「波动过大」，文案是「保持稳定」，不是「停止食用」。</li>
            <li>非零记录少于 {MIN_SAMPLE_DAYS} 天时显示「记录不足，暂不评估」，不猜。</li>
          </ul>

          <h2 id="data">数据与来源</h2>
          <div className="tablecard"><table className="sourcetable">
            <thead>
              <tr>
                <th>类别</th>
                <th>来源</th>
                <th>用在哪</th>
              </tr>
            </thead>
            <tbody>
              {SOURCES.map((s) => (
                <tr key={s.name}>
                  <td>{s.kind}</td>
                  <td>{s.name}</td>
                  <td>{s.use}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
          <p style={{ marginTop: 12, fontSize: 12.5 }}>
            当前收录：{stats.drugs} 种药物成分 · {stats.products} 种常见商品药 · {stats.foods} 种食物 ·{' '}
            {stats.rules} 条规则。食物按 {FOOD_GROUPS.length} 个分组浏览；缺失的营养素一律写 null，
            界面显示「未收录」，不用 0 代替。
          </p>

          <h2 id="evidence">证据分级</h2>
          <div className="tablecard"><table className="sourcetable">
            <thead>
              <tr>
                <th>等级</th>
                <th>含义</th>
                <th>例子</th>
              </tr>
            </thead>
            <tbody>
              {(Object.keys(EVIDENCE_LABEL) as (keyof typeof EVIDENCE_LABEL)[]).map((k) => {
                const Icon = EVIDENCE_ICON[k]
                return (
                  <tr key={k}>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <Icon size={13} strokeWidth={1.8} />
                        {EVIDENCE_LABEL[k]}
                      </span>
                    </td>
                    <td>
                      {k === 'label'
                        ? '药品说明书原文（禁忌、警告、用法）'
                        : k === 'literature'
                          ? '同行评议的临床研究或系统综述'
                          : '学会指南或专家共识'}
                    </td>
                    <td>
                      {k === 'label'
                        ? '辛伐他汀 × 西柚'
                        : k === 'literature'
                          ? '纳豆 MK-7 × 华法林'
                          : '胺碘酮 × 高碘食物'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>

          <h2 id="rules">{RULES.length} 条规则</h2>
          <p>
            每条规则都必须有说明书或文献支撑；没有证据的部分宁可写「暂无规则」，也不编一条凑数。
            下表可以逐条核对靶点、时间窗与证据等级。规则没有覆盖到的药物，药卡上会明确标注，
            而不是留一片空白——空白会被读成安全。
          </p>
          <div className="tablecard"><table className="sourcetable">
            <thead>
              <tr>
                <th>药物</th>
                <th>靶点</th>
                <th>窗口</th>
                <th>等级</th>
                <th>证据</th>
              </tr>
            </thead>
            <tbody>
              {RULES.map((r) => {
                const target =
                  r.target.kind === 'nutrient'
                    ? `${NUTRIENT_META[r.target.nutrient].label} ≥ ${r.target.threshold} ${r.target.unit}`
                    : r.target.kind === 'food'
                      ? r.target.foodIds.map((id) => FOOD_BY_ID[id]?.name ?? id).join('、')
                      : r.target.group
                return (
                  <tr key={r.id}>
                    <td>{DRUG_BY_ID[r.drugId]?.name ?? r.drugId}</td>
                    <td>{target}</td>
                    <td>±{r.windowHours}h</td>
                    <td>{r.severity === 3 ? '避免' : r.severity === 2 ? '注意' : '记录'}</td>
                    <td>{EVIDENCE_LABEL[r.evidence]}</td>
                  </tr>
                )
              })}
            </tbody>
          </table></div>

          <h2 id="scope">明确不做的事</h2>
          <ul>
            <li>不做药品说明书全文检索，不覆盖所有药物与所有食物。</li>
            <li>不给剂量调整建议，不判断「能不能停药」，不做诊断。</li>
            <li>不做账号、云同步、家人共享；没有任何运行时上传。</li>
            <li>不根据个人基因、肝肾功能、INR 个体化——规则是人群层面的。</li>
          </ul>

          <h2 id="disclaimer">免责声明</h2>
          <Disclaimer />

          <h2 id="repo">开源</h2>
          <p>
            源码采用 MIT 协议，构建链路为 Vite + React + TypeScript，无后端、无数据库。
            仓库内 docs/ 目录含架构、数据模型与规则说明。
          </p>
          <p style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
            <a href="https://github.com/" target="_blank" rel="noreferrer">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Github size={14} strokeWidth={1.8} />
                GitHub 仓库
                <ExternalLink size={12} strokeWidth={2} />
              </span>
            </a>
            <a href="#/week">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={14} strokeWidth={1.8} />
                查看一周稳定性
              </span>
            </a>
          </p>
        </div>

        <aside className="asidecard">
          <section className="panel">
            <div className="panel__head">
              <div className="sec-label">
                <SectionBadge kind="note" tone="mist" size={26} />
                目录
              </div>
            </div>
            <div className="panel__body" style={{ paddingTop: 6 }}>
              <nav className="toc">
                {[
                  ['why', '为什么做这个'],
                  ['model', '它怎么判断'],
                  ['vitk', '维生素 K 稳定性'],
                  ['data', '数据与来源'],
                  ['evidence', '证据分级'],
                  ['rules', `${RULES.length} 条规则`],
                  ['scope', '明确不做的事'],
                  ['disclaimer', '免责声明'],
                ].map(([id, label]) => (
                  <a
                    key={id}
                    href={`#${id}`}
                    onClick={(e) => {
                      e.preventDefault()
                      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                    }}
                  >
                    {label}
                  </a>
                ))}
              </nav>
            </div>
          </section>

          <section className="panel">
            <div className="panel__head">
              <div className="panel__title" style={{ fontSize: 15 }}>
                规模
              </div>
            </div>
            <div className="panel__body" style={{ display: 'grid', gap: 10 }}>
              {[
                ['药物成分', stats.drugs, '种'],
                ['商品药', stats.products, '种'],
                ['食物', stats.foods, '项'],
                ['规则', stats.rules, '条'],
              ].map(([label, value, unit]) => (
                <div
                  key={String(label)}
                  style={{
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    borderBottom: '1px dashed var(--line)',
                    paddingBottom: 8,
                  }}
                >
                  <span style={{ fontSize: 13, color: 'var(--muted)' }}>{label}</span>
                  <span className="num" style={{ fontSize: 22 }}>
                    {value}
                    <span style={{ fontSize: 11, color: 'var(--muted)', marginLeft: 4 }}>{unit}</span>
                  </span>
                </div>
              ))}
              <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.65 }}>
                食物分 {FOOD_GROUPS.length} 组，含米饭、馒头、面条等主食——主食的维生素 K
                接近 0，但钾与铁靠日积月累。
              </p>
            </div>
          </section>
        </aside>
      </div>
    </div>
  )
}
