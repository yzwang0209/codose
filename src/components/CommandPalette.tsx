import { useEffect, useMemo, useRef, useState } from 'react'
import { CornerDownLeft, Package, Search, Utensils, X } from 'lucide-react'
import type { Meal } from '../lib/types'
import { DRUGS, DRUG_BY_ID } from '../data/drugs'
import { PRODUCTS, PRODUCT_BY_ID, productDrugIds } from '../data/products'
import { FOODS } from '../data/foods'
import { MEAL_LABEL } from '../lib/format'
import { searchMeds } from '../lib/search'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { GroupGlyph } from './icons'
import { TimeField } from './TimeField'

type Mode =
  | { kind: 'search' }
  | { kind: 'dose'; drugId: string }
  | { kind: 'product'; productId: string }
  | { kind: 'meal'; foodId: string }

const EMPTY_MEALS: Meal[] = []

/** ⌘K / Ctrl+K：快速加药或加食物 */
export function CommandPalette() {
  const open = useUI((s) => s.palette)
  const setPalette = useUI((s) => s.setPalette)
  const toast = useUI((s) => s.toast)
  const openPicker = useUI((s) => s.openPicker)

  const regimens = useStore((s) => s.regimens)
  const days = useStore((s) => s.days)
  const activeDate = useStore((s) => s.activeDate)
  const meals = days[activeDate] ?? EMPTY_MEALS
  const addRegimen = useStore((s) => s.addRegimen)
  const addProductRegimens = useStore((s) => s.addProductRegimens)
  const updateRegimen = useStore((s) => s.updateRegimen)

  const [query, setQuery] = useState('')
  const [mode, setMode] = useState<Mode>({ kind: 'search' })
  const [dose, setDose] = useState('1')
  const [time, setTime] = useState('08:00')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setQuery('')
    setMode({ kind: 'search' })
    const t = window.setTimeout(() => inputRef.current?.focus(), 40)
    return () => window.clearTimeout(t)
  }, [open])

  const { medHits, foodHits } = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return { medHits: [], foodHits: [] as typeof FOODS }
    return {
      medHits: searchMeds(query, 6),
      foodHits: FOODS.filter(
        (f) => f.name.toLowerCase().includes(q) || (f.alias ?? []).some((a) => a.includes(q)),
      ).slice(0, 5),
    }
  }, [query])

  if (!open) return null

  const currentDrug =
    mode.kind === 'dose' ? DRUGS.find((d) => d.id === mode.drugId) : null
  const currentProduct =
    mode.kind === 'product' ? PRODUCT_BY_ID[mode.productId] : null
  const currentFood =
    mode.kind === 'meal' ? FOODS.find((f) => f.id === mode.foodId) : null

  const submitDose = () => {
    if (!currentDrug) return
    const mg = Number(dose)
    if (!(mg > 0) || mg > 5000) {
      toast('剂量请填 0.1–5000 mg 之间的数字', 'alert')
      return
    }
    const existing = regimens.find((r) => r.drugId === currentDrug.id)
    if (existing) {
      updateRegimen(existing.id, {
        doseMg: mg,
        times: [...new Set([...existing.times, time])].sort(),
      })
      toast(`已更新${currentDrug.name}：${mg} mg · ${time}`)
    } else {
      addRegimen(currentDrug.id, mg, [time])
      toast(`已添加${currentDrug.name} ${mg} mg · ${time}`)
    }
    setPalette(false)
  }

  const submitProduct = () => {
    if (!currentProduct) return
    const ids = productDrugIds(currentProduct)
    if (ids.length === 0) {
      toast(`${currentProduct.name} 的成分都还没收录，暂时无法评估`, 'alert')
      return
    }
    const n = addProductRegimens(currentProduct.id, time)
    toast(`已按${currentProduct.name}添加 ${n} 种成分 · ${time}`)
    setPalette(false)
  }

  return (
    <>
      <div className="scrim" onClick={() => setPalette(false)} aria-hidden />
      <div className="palette" role="dialog" aria-modal="true" aria-label="快速添加">
        <div className="palette__input">
          <Search size={17} strokeWidth={1.8} color="var(--muted)" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode.kind === 'search' ? '搜索药名、商品名或食物…' : '确认'}
            aria-label="搜索药物或食物"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setPalette(false)
              if (e.key === 'Enter' && mode.kind === 'dose') submitDose()
            }}
          />
          <button
            className="icon-btn"
            style={{ width: 30, height: 30 }}
            onClick={() => setPalette(false)}
            aria-label="关闭"
          >
            <X size={15} strokeWidth={2} />
          </button>
        </div>

        {mode.kind === 'dose' && currentDrug ? (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div className="label">药物</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{currentDrug.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>{currentDrug.class}</div>
            </div>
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
                <TimeField value={time} label="服用时间" onCommit={setTime} />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn--primary" onClick={submitDose}>
                <CornerDownLeft size={14} strokeWidth={2} />
                添加
              </button>
              <button className="btn btn--ghost" onClick={() => setMode({ kind: 'search' })}>
                返回
              </button>
            </div>
            <p style={{ fontSize: 11.5, color: 'var(--muted)', lineHeight: 1.6 }}>
              剂量请照处方填写。这里不做任何剂量建议。
            </p>
          </div>
        ) : null}

        {mode.kind === 'product' && currentProduct ? (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <div className="label">商品药</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{currentProduct.name}</div>
              <div style={{ fontSize: 12.5, color: 'var(--muted)' }}>
                {currentProduct.form} · 含 {currentProduct.ingredients.length} 种成分
              </div>
            </div>

            <ul className="inglist inglist--compact">
              {currentProduct.ingredients.map((ing, idx) => {
                const spec = ing.kind === 'drug' ? ing : null
                const d = spec ? DRUG_BY_ID[spec.drugId] : null
                return (
                  <li className={d ? 'ing' : 'ing ing--other'} key={idx}>
                    <span className="ing__dot" aria-hidden />
                    <span className="ing__name">{d ? d.name : ing.kind === 'other' ? ing.name : ''}</span>
                    <span className="ing__meta">
                      {d && spec
                        ? `${spec.doseMg ?? '—'} mg`
                        : (ing.kind === 'other' ? (ing.note ?? '未收录') : '未收录')}
                    </span>
                  </li>
                )
              })}
            </ul>

            {currentProduct.note ? (
              <p style={{ fontSize: 12, color: 'var(--ink-soft)', lineHeight: 1.65 }}>
                {currentProduct.note}
              </p>
            ) : null}

            <div className="field">
              <span className="field__label">服用时间</span>
              <TimeField value={time} label="服用时间" onCommit={setTime} />
            </div>

            <div style={{ display: 'flex', gap: 8 }}>
              <button className="btn btn--primary" onClick={submitProduct}>
                <CornerDownLeft size={14} strokeWidth={2} />
                按此药添加
              </button>
              <button className="btn btn--ghost" onClick={() => setMode({ kind: 'search' })}>
                返回
              </button>
            </div>
          </div>
        ) : null}

        {mode.kind === 'meal' && currentFood ? (
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div>
              <div className="label">加入哪一餐</div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{currentFood.name}</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {meals.length === 0 ? (
                <button
                  className="btn btn--primary"
                  onClick={() => {
                    const id = useStore.getState().addMeal('dinner')
                    setPalette(false)
                    if (id) openPicker(id, currentFood.id)
                  }}
                >
                  <Utensils size={14} strokeWidth={1.8} />
                  新建晚餐并加入
                </button>
              ) : null}
              {meals.map((m) => (
                <button
                  key={m.id}
                  className="btn btn--ghost"
                  onClick={() => {
                    setPalette(false)
                    openPicker(m.id, currentFood.id)
                  }}
                >
                  {MEAL_LABEL[m.slot]} · {m.time}
                </button>
              ))}
            </div>
            <button className="btn btn--quiet btn--sm" onClick={() => setMode({ kind: 'search' })}>
              返回
            </button>
          </div>
        ) : null}

        {mode.kind === 'search' ? (
          <div className="palette__list">
            {!query.trim() ? (
              <p style={{ padding: '14px 10px', fontSize: 12.5, color: 'var(--muted)', lineHeight: 1.7 }}>
                输入药名或食物名。药可以输商品名（如「感冒灵」「芬必得」），也可以输成分名（如「对乙酰氨基酚」）。
              </p>
            ) : null}

            {medHits.length > 0 ? (
              <>
                <div className="palette__group label">药物</div>
                {medHits.map((hit) =>
                  hit.kind === 'drug' ? (
                    <button
                      key={`d-${hit.drug.id}`}
                      className="palette__item"
                      onClick={() => {
                        setMode({ kind: 'dose', drugId: hit.drug.id })
                        const existing = regimens.find((r) => r.drugId === hit.drug.id)
                        if (existing) {
                          setDose(String(existing.doseMg))
                          setTime(existing.times[0] ?? '08:00')
                        }
                      }}
                    >
                      <span style={{ color: 'var(--primary)' }}>
                        <Utensils size={15} strokeWidth={1.6} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 13.5 }}>{hit.drug.name}</span>
                        <span style={{ display: 'block', fontSize: 11.5, color: 'var(--muted)' }}>
                          {hit.drug.class}
                        </span>
                      </span>
                      <span className="k">
                        {regimens.some((r) => r.drugId === hit.drug.id) ? '已添加 · 更新' : '添加'}
                      </span>
                    </button>
                  ) : (
                    <button
                      key={`p-${hit.product.id}`}
                      className="palette__item"
                      onClick={() => setMode({ kind: 'product', productId: hit.product.id })}
                    >
                      <span style={{ color: 'var(--alert)' }}>
                        <Package size={15} strokeWidth={1.6} />
                      </span>
                      <span style={{ minWidth: 0 }}>
                        <span style={{ display: 'block', fontSize: 13.5 }}>{hit.product.name}</span>
                        <span style={{ display: 'block', fontSize: 11.5, color: 'var(--muted)' }}>
                          商品药 · 含 {hit.product.ingredients.length} 种成分
                        </span>
                      </span>
                      <span className="k">展开…</span>
                    </button>
                  ),
                )}
              </>
            ) : null}

            {foodHits.length > 0 ? (
              <>
                <div className="palette__group label">食物</div>
                {foodHits.map((f) => (
                  <button
                    key={f.id}
                    className="palette__item"
                    onClick={() => setMode({ kind: 'meal', foodId: f.id })}
                  >
                    <span style={{ color: 'var(--primary)' }}>
                      <GroupGlyph group={f.group} size={15} />
                    </span>
                    <span style={{ minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: 13.5 }}>{f.name}</span>
                      <span style={{ display: 'block', fontSize: 11.5, color: 'var(--muted)' }}>
                        {f.group}
                      </span>
                    </span>
                    <span className="k">加入…</span>
                  </button>
                ))}
              </>
            ) : null}

            {query.trim() && medHits.length === 0 && foodHits.length === 0 ? (
              <div className="sheet__empty">
                没有找到。药库 {DRUGS.length} 种成分 + {PRODUCTS.length} 种商品药，食物库 {FOODS.length} 项。
                没有收录不代表没有相互作用，只是还没整理到它。
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="palette__foot">
          <span>Esc 关闭</span>
          <span>Enter 确认</span>
          <span style={{ marginLeft: 'auto' }}>⌘K / Ctrl+K</span>
        </div>
      </div>
    </>
  )
}
