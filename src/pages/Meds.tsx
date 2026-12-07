import { useMemo, useState } from 'react'
import { Check, Package, Plus, Search, Trash2, X } from 'lucide-react'
import { DRUGS, DRUG_BY_ID } from '../data/drugs'
import { PRODUCT_BY_ID, PRODUCTS, productDrugIds } from '../data/products'
import { FOODS } from '../data/foods'
import { RULES_BY_DRUG } from '../data/rules'
import type { ClockTime, Product, Regimen } from '../lib/types'
import { EVIDENCE_LABEL, formatDose } from '../lib/format'
import { searchMeds } from '../lib/search'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { Disclaimer } from '../components/Disclaimer'
import { TimeField } from '../components/TimeField'
import { EmptyMedsArt, HeroMeds, SectionBadge } from '../components/art'
import { WarfarinDose } from '../components/WarfarinDose'

/** 搜索框为空时先摆出来的高频药，省得每次都要打字 */
const QUICK_IDS = [
  'paracetamol',
  'ibuprofen',
  'amlodipine',
  'metformin',
  'atorvastatin',
  'omeprazole',
  'warfarin',
  'levothyroxine',
]

type Picked = { kind: 'drug'; id: string } | { kind: 'product'; id: string } | null

export function MedsPage() {
  const regimens = useStore((s) => s.regimens)
  const addRegimen = useStore((s) => s.addRegimen)
  const updateRegimen = useStore((s) => s.updateRegimen)
  const removeRegimen = useStore((s) => s.removeRegimen)
  const addProductRegimens = useStore((s) => s.addProductRegimens)
  const removeProductRegimens = useStore((s) => s.removeProductRegimens)
  const toast = useUI((s) => s.toast)

  const [query, setQuery] = useState('')
  const [picked, setPicked] = useState<Picked>(null)
  const [dose, setDose] = useState('1')
  const [time, setTime] = useState<ClockTime>('08:00')
  const [editing, setEditing] = useState<string | null>(null)
  const [confirming, setConfirming] = useState<string | null>(null)

  const hits = useMemo(() => {
    if (query.trim()) return searchMeds(query, 6)
    return QUICK_IDS.flatMap((id) => {
      const drug = DRUG_BY_ID[id]
      return drug ? [{ kind: 'drug' as const, drug, score: 0 }] : []
    })
  }, [query])

  const selectedDrug = picked?.kind === 'drug' ? DRUG_BY_ID[picked.id] : null
  const selectedProduct = picked?.kind === 'product' ? PRODUCT_BY_ID[picked.id] : null
  const activeDrugId = selectedDrug?.id ?? null
  const already = activeDrugId ? regimens.find((r) => r.drugId === activeDrugId) : undefined

  const totalRules = useMemo(
    () => regimens.reduce((n, r) => n + (RULES_BY_DRUG[r.drugId]?.length ?? 0), 0),
    [regimens],
  )

  const pickDrug = (id: string) => {
    setPicked({ kind: 'drug', id })
    const existing = regimens.find((r) => r.drugId === id)
    if (existing) {
      setDose(String(existing.doseMg))
      setTime(existing.times[0] ?? '08:00')
    } else {
      setDose('1')
    }
  }

  const pickProduct = (product: Product) => {
    setPicked({ kind: 'product', id: product.id })
    const first = product.ingredients.find((i) => i.kind === 'drug' && i.doseMg)
    if (first && first.kind === 'drug' && first.doseMg) setDose(String(first.doseMg))
  }

  const submitDrug = () => {
    if (!selectedDrug) return
    const mg = Number(dose)
    if (!(mg > 0) || mg > 5000) {
      toast('剂量请填 0.1–5000 mg 之间的数字', 'alert')
      return
    }
    if (!/^\d{2}:\d{2}$/.test(time)) {
      toast('时间格式应为 HH:mm', 'alert')
      return
    }
    if (already) {
      updateRegimen(already.id, {
        doseMg: mg,
        times: [...new Set([...already.times, time])].sort(),
      })
      toast(`${selectedDrug.name} 已更新：${mg} mg · ${time}`)
    } else {
      addRegimen(selectedDrug.id, mg, [time])
      toast(`已添加 ${selectedDrug.name} ${mg} mg · ${time}`)
    }
  }

  const submitProduct = () => {
    if (!selectedProduct) return
    if (!/^\d{2}:\d{2}$/.test(time)) {
      toast('时间格式应为 HH:mm', 'alert')
      return
    }
    const ids = productDrugIds(selectedProduct)
    if (ids.length === 0) {
      toast(`${selectedProduct.name} 的成分都还没收录，暂时无法评估`, 'alert')
      return
    }
    const n = addProductRegimens(selectedProduct.id, time)
    const others = selectedProduct.ingredients.length - ids.length
    toast(
      others > 0
        ? `已按${selectedProduct.name}添加 ${n} 种成分，另有 ${others} 种未收录`
        : `已按${selectedProduct.name}添加 ${n} 种成分`,
    )
  }

  return (
    <div className="page">
      <header className="pagehead">
        <div>
          <div className="pagehead__meta">
            <span className="sec-label">用药 · MEDS</span>
            <span className="tag tag--soft">
              {regimens.length} / {DRUGS.length} 种
            </span>
            <span className="tag tag--soft">{totalRules} 条相关饮食注意</span>
          </div>
          <h1 className="pagehead__title">
            正在吃的药，<em>说清楚就行。</em>
          </h1>
          <p className="pagehead__sub">
            只记录药名、单次剂量与服用时间。数据存在本机，不上传；剂量请照处方填写，本工具不提供个体化用药建议。华法林页的 IWPC 参考是群体模型估算，需与医生核对。
          </p>
        </div>
        <HeroMeds className="pagehead__hero" />
      </header>

      <div className="meds">
        <section className="panel">
          <div className="panel__head">
            <div className="panel__title">
              <SectionBadge kind="pill" tone="mint" size={26} />
              我的用药方案
            </div>
            <span className="tag tag--soft">{regimens.length} 条</span>
          </div>

          {regimens.length === 0 ? (
            <div className="empty">
              <div className="empty__art">
                <EmptyMedsArt size={92} />
              </div>
              <h2 className="empty__title">还没有添加药物</h2>
              <p className="empty__text">
                从右侧搜索一种药，填上剂量与时间。至少一种药，今日页才会开始比对餐次。
              </p>
            </div>
          ) : null}

          {regimens.map((r) => (
            <RegimenCard
              key={r.id}
              regimen={r}
              editing={editing === r.id}
              confirming={confirming === r.id}
              onEdit={() => {
                setEditing(editing === r.id ? null : r.id)
                setConfirming(null)
              }}
              onCancel={() => setEditing(null)}
              onSave={(patch) => {
                updateRegimen(r.id, patch)
                setEditing(null)
                toast('已保存')
              }}
              onAskDelete={() => {
                setConfirming(r.id)
                setEditing(null)
              }}
              onCancelDelete={() => setConfirming(null)}
              onDelete={() => {
                const name = DRUG_BY_ID[r.drugId]?.name ?? '药物'
                removeRegimen(r.id)
                setConfirming(null)
                toast(`已删除 ${name}，今日冲突已重算`, 'alert')
              }}
              onRemoveProduct={
                r.viaProductId
                  ? () => {
                      const product = PRODUCT_BY_ID[r.viaProductId!]
                      removeProductRegimens(r.viaProductId!)
                      setConfirming(null)
                      toast(`已移除 ${product?.name ?? '该药'} 带入的全部成分`, 'alert')
                    }
                  : undefined
              }
            />
          ))}
        </section>

        <div className="col" style={{ gap: 16 }}>
          <section className="panel">
            <div className="panel__head">
              <div className="panel__title">
                <SectionBadge kind="note" tone="peach" size={26} />
                添加 / 更新
              </div>
            </div>
            <div className="panel__body formgrid">
              <label className="field">
                <span className="field__label">搜索药物</span>
                <span className="searchbox">
                  <Search size={15} strokeWidth={1.8} color="var(--muted)" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="感冒灵 / 芬必得 / 对乙酰氨基酚…"
                    aria-label="搜索药物，支持商品名、通用名与俗称"
                  />
                  {query ? (
                    <button
                      type="button"
                      aria-label="清空搜索"
                      onClick={() => {
                        setQuery('')
                        setPicked(null)
                      }}
                    >
                      <X size={13} strokeWidth={2} />
                    </button>
                  ) : null}
                </span>
              </label>

              {!picked ? (
                <div className="medhits" role="listbox" aria-label="搜索结果">
                  {hits.length === 0 ? (
                    <p className="medhits__empty">
                      没找到这一项。可以试试通用名，例如「对乙酰氨基酚」「布洛芬」；也可以直接输商品名，如「感冒灵」「芬必得」。
                      <br />
                      没有收录不等于它不和食物相互作用——只是本工具还没整理到它。拿不准时，把成分名给药师看。
                    </p>
                  ) : null}
                  {hits.map((hit) =>
                    hit.kind === 'drug' ? (
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        className="medhit"
                        key={`d-${hit.drug.id}`}
                        onClick={() => pickDrug(hit.drug.id)}
                      >
                        <span className="medhit__name">{hit.drug.name}</span>
                        <span className="medhit__meta">
                          {(RULES_BY_DRUG[hit.drug.id] ?? []).length} 条规则 · {hit.drug.class}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        role="option"
                        aria-selected={false}
                        className="medhit medhit--product"
                        key={`p-${hit.product.id}`}
                        onClick={() => pickProduct(hit.product)}
                      >
                        <span className="medhit__name">
                          <Package size={13} strokeWidth={1.8} />
                          {hit.product.name}
                        </span>
                        <span className="medhit__meta">
                          含 {hit.product.ingredients.length} 种成分 · {hit.product.form}
                        </span>
                      </button>
                    ),
                  )}
                  {!query.trim() ? (
                    <p className="medhits__hint">以上为常用药。直接输入药盒上的名字，识别率更高。</p>
                  ) : null}
                </div>
              ) : null}

              {selectedDrug ? (
                <>
                  <div className="picked">
                    <div>
                      <div className="picked__name">{selectedDrug.name}</div>
                      <div className="picked__meta">{selectedDrug.class}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      onClick={() => setPicked(null)}
                    >
                      换一个
                    </button>
                  </div>
                  <p className="picked__notes">{selectedDrug.notes}</p>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <label className="field">
                      <span className="field__label">单次剂量 (mg)</span>
                      <input
                        className="input input--mono"
                        type="number"
                        min={0.1}
                        max={5000}
                        step={0.5}
                        value={dose}
                        onChange={(e) => setDose(e.target.value)}
                      />
                    </label>
                    <div className="field">
                      <span className="field__label">服用时间</span>
                      <TimeField value={time} label="服用时间" onCommit={(t) => setTime(t)} />
                    </div>
                  </div>

                  <button className="btn btn--primary btn--block" onClick={submitDrug}>
                    <Plus size={15} strokeWidth={2} />
                    {already ? `更新 ${selectedDrug.name}` : '添加到我的方案'}
                  </button>

                  <RuleChips drugId={selectedDrug.id} />
                  <ProductReverse drugId={selectedDrug.id} onPick={pickProduct} />
                </>
              ) : null}

              {selectedProduct ? (
                <>
                  <div className="picked">
                    <div>
                      <div className="picked__name">{selectedProduct.name}</div>
                      <div className="picked__meta">
                        {selectedProduct.form} · 含 {selectedProduct.ingredients.length} 种成分
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn--quiet btn--sm"
                      onClick={() => setPicked(null)}
                    >
                      换一个
                    </button>
                  </div>

                  <IngredientList product={selectedProduct} />

                  {selectedProduct.flags?.length ? (
                    <p className="picked__flag">
                      制剂本身：{selectedProduct.flags.join(' · ')}
                      {selectedProduct.note ? ` —— ${selectedProduct.note}` : ''}
                    </p>
                  ) : selectedProduct.note ? (
                    <p className="picked__notes">{selectedProduct.note}</p>
                  ) : null}

                  <div className="field">
                    <span className="field__label">服用时间（各成分共用）</span>
                    <TimeField value={time} label="服用时间" onCommit={(t) => setTime(t)} />
                  </div>

                  <button className="btn btn--primary btn--block" onClick={submitProduct}>
                    <Plus size={15} strokeWidth={2} />
                    按此药添加 {productDrugIds(selectedProduct).length || 0} 种成分
                  </button>

                  <p className="picked__foot">
                    剂量按说明书规格带入。未收录的成分不会参与计算，但会记在这里，避免你误以为「已经查过了」。
                  </p>
                </>
              ) : null}
            </div>
          </section>

          <Disclaimer compact />

          {regimens.some((r) => r.drugId === 'warfarin') ? <WarfarinDose /> : null}

          <section className="panel">
            <div className="panel__head">
              <div className="panel__title" style={{ fontSize: 15 }}>
                数据口径
              </div>
            </div>
            <div className="panel__body" style={{ fontSize: 12.5, color: 'var(--ink-soft)', lineHeight: 1.7 }}>
              <p>
                {DRUGS.length} 种药物成分、{PRODUCTS.length} 种常见商品药、{FOODS.length} 种食物、{' '}
                {Object.values(RULES_BY_DRUG).reduce((n, list) => n + list.length, 0)} 条规则。
                来源逐条写在「关于」页与 docs/sources.md。
                每条规则都标注证据等级：说明书 / 临床文献 / 专家共识。
              </p>
              <p style={{ marginTop: 8 }}>
                缺失的营养素写「未收录」，不用 0 代替；含缺失值的计算结果会标 *。
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

/** 成分清单：已收录的带规则数，未收录的灰掉并说明 */
function IngredientList({ product }: { product: Product }) {
  return (
    <ul className="inglist">
      {product.ingredients.map((ing, idx) => {
        const spec = ing.kind === 'drug' ? ing : null
        const drug = spec ? DRUG_BY_ID[spec.drugId] : null
        const rules = drug ? (RULES_BY_DRUG[drug.id] ?? []) : []
        const top = rules[0]
        return (
          <li className={drug ? 'ing' : 'ing ing--other'} key={`${ing.kind}-${idx}`}>
            <span className="ing__dot" data-level={top ? top.severity : 0} aria-hidden />
            <span className="ing__name">{drug ? drug.name : ing.kind === 'other' ? ing.name : ''}</span>
            <span className="ing__meta">
              {drug && spec
                ? `${spec.doseMg ?? '—'} mg · ${rules.length ? `${rules.length} 条规则` : '暂无规则'}`
                : (ing.kind === 'other' ? (ing.note ?? '未收录') : '未收录')}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function RuleChips({ drugId }: { drugId: string }) {
  const rules = RULES_BY_DRUG[drugId] ?? []
  if (rules.length === 0) {
    return (
      <p className="picked__foot picked__foot--note">
        已收录，但暂无可靠的食物交互规则。没有被列出不等于安全——这份规则表只覆盖有说明书或文献支持的部分。
      </p>
    )
  }
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
      {rules.map((rule) => (
        <span className="tag tag--lowercase" key={rule.id}>
          {rule.topic} · {rule.severity === 3 ? '避免' : rule.severity === 2 ? '注意' : '记录'}
        </span>
      ))}
    </div>
  )
}

/** 成分 → 常见商品药的反向索引：知道成分、不知道药名时的入口 */
function ProductReverse({ drugId, onPick }: { drugId: string; onPick: (p: Product) => void }) {
  const products = PRODUCTS.filter((p) =>
    p.ingredients.some((i) => i.kind === 'drug' && i.drugId === drugId),
  )
  if (products.length === 0) return null
  return (
    <div className="reverse">
      <div className="reverse__label">含此成分的常见药</div>
      <div className="reverse__list">
        {products.map((p) => (
          <button
            type="button"
            className="tag tag--lowercase reverse__item"
            key={p.id}
            onClick={() => onPick(p)}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function RegimenCard({
  regimen,
  editing,
  confirming,
  onEdit,
  onCancel,
  onSave,
  onAskDelete,
  onCancelDelete,
  onDelete,
  onRemoveProduct,
}: {
  regimen: Regimen
  editing: boolean
  confirming: boolean
  onEdit: () => void
  onCancel: () => void
  onSave: (patch: { doseMg: number; times: ClockTime[]; note?: string }) => void
  onAskDelete: () => void
  onCancelDelete: () => void
  onDelete: () => void
  onRemoveProduct?: () => void
}) {
  const drug = DRUG_BY_ID[regimen.drugId]
  const rules = RULES_BY_DRUG[regimen.drugId] ?? []
  const product = regimen.viaProductId ? PRODUCT_BY_ID[regimen.viaProductId] : undefined

  const [dose, setDose] = useState(String(regimen.doseMg))
  const [times, setTimes] = useState<ClockTime[]>(regimen.times)
  const [note, setNote] = useState(regimen.note ?? '')

  if (!drug) return null

  return (
    <article className="medcard">
      <div className="medcard__top">
        <div style={{ minWidth: 0 }}>
          <div className="medcard__name">
            {drug.name}
            {drug.brand ? <span className="medcard__brand">{drug.brand}</span> : null}
          </div>
          <div className="medcard__class">{drug.class}</div>
          {product ? (
            <div className="medcard__via">
              <Package size={11} strokeWidth={1.8} />
              由「{product.name}」带入
            </div>
          ) : null}
        </div>
        <div className="medcard__dose">
          <div className="medcard__doseval">{formatDose(regimen.doseMg)}</div>
          <div className="medcard__times">
            {regimen.times.map((t) => (
              <span className="tag" key={t}>
                {t}
              </span>
            ))}
          </div>
        </div>
      </div>

      {regimen.note ? <p className="medcard__note">{regimen.note}</p> : null}

      <div className="medcard__foot">
        <div className="medcard__flags">
          {rules.slice(0, 3).map((r) => (
            <span className="tag tag--lowercase" key={r.id}>
              {r.topic}
            </span>
          ))}
          {rules.length > 3 ? <span className="tag tag--lowercase">+{rules.length - 3}</span> : null}
          {rules.length === 0 ? (
            <span className="tag tag--lowercase tag--muted">已收录 · 暂无规则</span>
          ) : null}
        </div>
        <div className="medcard__actions">
          {onRemoveProduct ? (
            <button className="btn btn--quiet btn--sm" onClick={onRemoveProduct}>
              移除整组
            </button>
          ) : null}
          <button className="btn btn--quiet btn--sm" onClick={onEdit}>
            {editing ? '收起' : '编辑'}
          </button>
          <button className="btn btn--quiet btn--sm" onClick={onAskDelete} aria-label={`删除${drug.name}`}>
            <Trash2 size={13} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {confirming ? (
        <div style={{ marginTop: 10 }}>
          <div className="confirm">
            <span>删除「{drug.name}」后今日冲突会重新计算，此操作不可撤销。</span>
            <div className="confirm__actions">
              <button className="btn btn--danger btn--sm" onClick={onDelete}>
                确认删除
              </button>
              <button className="btn btn--ghost btn--sm" onClick={onCancelDelete}>
                取消
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {editing ? (
        <div style={{ marginTop: 12, display: 'grid', gap: 10 }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label className="field">
              <span className="field__label">单次剂量 (mg)</span>
              <input
                className="input input--mono"
                type="number"
                min={0.1}
                max={5000}
                step={0.5}
                value={dose}
                onChange={(e) => setDose(e.target.value)}
              />
            </label>
            <label className="field">
              <span className="field__label">备注</span>
              <input
                className="input"
                value={note}
                placeholder="例如：随餐服用"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </div>

          <div className="field">
            <span className="field__label">服用时间（可多个）</span>
            <div className="times-edit">
              {times.map((t, i) => (
                <span className="time-pill" key={`${t}-${i}`}>
                  <TimeField
                    className="time-pill__input"
                    value={t}
                    label={`第 ${i + 1} 个服用时间`}
                    onCommit={(next) => {
                      const copy = [...times]
                      copy[i] = next as ClockTime
                      setTimes(copy)
                    }}
                  />
                  {times.length > 1 ? (
                    <button
                      type="button"
                      aria-label="移除这个时间"
                      onClick={() => setTimes(times.filter((_, idx) => idx !== i))}
                    >
                      <X size={12} strokeWidth={2} />
                    </button>
                  ) : null}
                </span>
              ))}
              <button
                type="button"
                className="btn btn--ghost btn--sm"
                onClick={() => setTimes([...times, '12:00'])}
              >
                <Plus size={13} strokeWidth={2} />
                时间
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn--primary btn--sm"
              onClick={() => {
                const mg = Number(dose)
                if (!(mg > 0) || mg > 5000) return
                onSave({ doseMg: mg, times, note: note.trim() || undefined })
              }}
            >
              <Check size={14} strokeWidth={2.2} />
              保存
            </button>
            <button className="btn btn--ghost btn--sm" onClick={onCancel}>
              取消
            </button>
            <span style={{ marginLeft: 'auto', fontSize: 11.5, color: 'var(--muted)', alignSelf: 'center' }}>
              {rules.length} 条规则 · {EVIDENCE_LABEL[rules[0]?.evidence ?? 'label']}
            </span>
          </div>
        </div>
      ) : null}
    </article>
  )
}
