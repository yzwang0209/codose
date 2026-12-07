import { useEffect, useRef } from 'react'
import type { RefObject } from 'react'
import { ArrowRight, Info, X } from 'lucide-react'
import type { Finding } from '../lib/types'
import { RULE_BY_ID } from '../data/rules'
import { EVIDENCE_LABEL, LEVEL_HINT, LEVEL_LABEL, formatNumber } from '../lib/format'
import { formatDelta } from '../lib/time'
import { useUI } from '../lib/ui'
import { useRoute } from '../lib/router'
import { LevelGlyph } from './icons'
import { BulbSticker, ShieldSticker } from './art'
import { DRUG_BY_ID } from '../data/drugs'
import { auditWindow, profileOf } from '../lib/pk'

export function EvidenceDrawer() {
  const { open, finding, stability } = useUI((s) => s.drawer)
  const close = useUI((s) => s.closeDrawer)
  const [, navigate] = useRoute()
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [open, close])

  if (!open || (!finding && !stability)) return null

  return (
    <>
      <div className="scrim" onClick={close} aria-hidden />
      <aside
        className="drawer"
        role="dialog"
        aria-modal="true"
        aria-label={finding ? '冲突依据' : '维生素 K 稳定性'}
      >
        {finding ? (
          <FindingDetail finding={finding} onClose={close} closeRef={closeRef} />
        ) : (
          <StabilityDetail
            onClose={close}
            closeRef={closeRef}
            onWeek={() => {
              close()
              navigate('week')
            }}
          />
        )}
      </aside>
    </>
  )
}

function FindingDetail({
  finding,
  onClose,
  closeRef,
}: {
  finding: Finding
  onClose: () => void
  closeRef: RefObject<HTMLButtonElement | null>
}) {
  const rule = RULE_BY_ID[finding.ruleId]
  const drug = DRUG_BY_ID[finding.drugId]
  const profile = drug ? profileOf(drug) : null
  const windowAudit = profile && rule ? auditWindow(profile, rule.windowHours) : null
  const foodLabel =
    finding.foodNames.length > 1
      ? `${finding.foodNames[0]} 等 ${finding.foodNames.length} 样`
      : (finding.foodNames[0] ?? '这一餐')
  const decimals = finding.unit === '份' ? 1 : finding.unit === 'µg' ? 0 : 1

  return (
    <>
      <div className="drawer__head">
        <div className="drawer__top">
          <span className={`level level--${finding.level}`}>
            <LevelGlyph level={finding.level} />
            {LEVEL_LABEL[finding.level]}
          </span>
          <span className="tag tag--soft">{finding.topic}</span>
          <button
            ref={closeRef}
            className="icon-btn"
            style={{ marginLeft: 'auto' }}
            onClick={onClose}
            aria-label="关闭"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>
        <h2 className="drawer__title">
          {foodLabel}
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 16, color: 'var(--muted)', padding: '0 6px' }}>
            ×
          </span>
          {finding.drugName}
        </h2>
        <p className="drawer__sub">
          {LEVEL_HINT[finding.level]} · {formatDelta(finding.deltaMinutes)}
        </p>
      </div>

      <div className="drawer__body">
        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">01</span> 机制
          </div>
          <p className="sec__body">{finding.mechanism}</p>
        </section>

        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">02</span> 这一餐算了什么
          </div>
          <dl className="kv">
            <dt>摄入</dt>
            <dd>
              {formatNumber(finding.intake, decimals)} {finding.unit}
              <small>{finding.foodNames.join('、')}</small>
            </dd>
            <dt>阈值</dt>
            <dd>
              {formatNumber(finding.threshold, decimals)} {finding.unit}
              <small>{rule?.target.kind === 'nutrient' ? '一餐参考上限' : '一份 = 暴露度 1.0'}</small>
            </dd>
            <dt>剂量暴露 E</dt>
            <dd>
              {finding.exposure.toFixed(2)}
              <div className="meter">
                <div
                  className="meter__fill"
                  style={{ width: `${Math.min(100, finding.exposure * 100)}%` }}
                />
              </div>
            </dd>
            <dt>时间窗</dt>
            <dd>
              ±{rule?.windowHours ?? '—'} 小时
              <small>超出窗口后线性衰减，窗口外 1 倍距离归零</small>
              {profile && windowAudit?.t20Hours ? (
                <small>
                  按说明书 t½ {profile.halfLifeHours} h、Tmax {profile.tmaxHours} h 推算，浓度降到峰值
                  20% 约需 {Math.round(windowAudit.t20Hours)} h
                  {windowAudit.verdict === 'conservative'
                    ? '——窗口短于该时点，属保守估计'
                    : windowAudit.verdict === 'tight'
                      ? '——窗口长于该时点，设置偏宽'
                      : ''}
                </small>
              ) : null}
            </dd>
            <dt>时序暴露 T</dt>
            <dd>{finding.timeFactor.toFixed(2)}</dd>
            <dt>评分</dt>
            <dd>
              {finding.score.toFixed(2)}
              <small>
                {finding.severity} × (0.6 × min(E,1) + 0.4 × T) ={' '}
                {(finding.severity * (0.6 * Math.min(finding.exposure, 1) + 0.4 * finding.timeFactor)).toFixed(2)}
              </small>
            </dd>
          </dl>
          <p className="sec__body" style={{ marginTop: 10, fontSize: 12.5, color: 'var(--muted)' }}>
            这顿饭：{finding.mealTime}；本次服药：{finding.doseTime}
          </p>
        </section>

        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">03</span> 怎么做
          </div>
          <div className="advice">
            <span className="advice__icon">
              <BulbSticker size={17} />
            </span>
            <span>{finding.advice}</span>
          </div>
        </section>

        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">04</span> 原文与出处
          </div>
          <blockquote className="quote">
            {rule?.source ?? finding.source}
            <span className="quote__src">证据等级：{EVIDENCE_LABEL[finding.evidence]}</span>
          </blockquote>
          {drug ? (
            <p className="sec__body" style={{ marginTop: 10, fontSize: 12.5, color: 'var(--muted)' }}>
              {drug.class}
              {drug.halfLifeHours ? ` · 半衰期约 ${drug.halfLifeHours} 小时` : ''}
            </p>
          ) : null}
        </section>

        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">05</span> 证据分级
          </div>
          <p className="sec__body" style={{ fontSize: 12.5 }}>
            说明书 &gt; 临床文献 &gt; 专家共识。数值来自公开食品成分库，规则阈值来自说明书或文献，
            两者都不是针对个人的用药方案。
          </p>
        </section>
      </div>

      <div className="drawer__foot" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <ShieldSticker size={16} />
        <span>仅用于健康教育，不构成医疗建议。请勿据此自行停药、换药或调整剂量。</span>
      </div>
    </>
  )
}

function StabilityDetail({
  onClose,
  closeRef,
  onWeek,
}: {
  onClose: () => void
  closeRef: RefObject<HTMLButtonElement | null>
  onWeek: () => void
}) {
  return (
    <>
      <div className="drawer__head">
        <div className="drawer__top">
          <span className="tag tag--primary">稳定性模型</span>
          <button
            ref={closeRef}
            className="icon-btn"
            style={{ marginLeft: 'auto' }}
            onClick={onClose}
            aria-label="关闭"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>
        <h2 className="drawer__title">维生素 K：稳定性比绝对值重要</h2>
        <p className="drawer__sub">华法林最怕的不是「吃了菠菜」，而是「这周吃、下周不吃」。</p>
      </div>
      <div className="drawer__body">
        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">01</span> 怎么算
          </div>
          <p className="sec__body">
            先按《中国食物成分表》与 USDA 数据把每餐的维生素 K 折算成微克，累加成每日摄入；
            再取最近 7 天的变异系数 CV 与「今日 / 基线中位数」的比值。
          </p>
          <dl className="kv" style={{ marginTop: 12 }}>
            <dt>CV</dt>
            <dd>sd / mean，参考 &lt; 0.50</dd>
            <dt>spike</dt>
            <dd>今日 / median(非零摄入)，参考 &lt; 2</dd>
            <dt>评估门槛</dt>
            <dd>至少 3 天有非零记录，否则不评估</dd>
          </dl>
        </section>
        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">02</span> 为什么不是「禁食菠菜」
          </div>
          <p className="sec__body">
            维生素 K 是华法林的作用靶点。摄入量长期稳定时，医生会根据 INR 把剂量调到合适区间；
            真正危险的是摄入量突然翻倍或骤降，让 INR 漂出治疗窗。所以系统给的是「保持稳定」，
            不是「别吃」。
          </p>
        </section>
        <section className="sec">
          <div className="sec__title">
            <span className="sec-label__no">03</span> 局限
          </div>
          <div className="nofinding">
            <Info size={16} strokeWidth={1.8} />
            <span>
              食物成分表给的是平均值，同一把菠菜的维生素 K 可能相差 30% 以上；本工具只反映记录到的部分，
              不能替代 INR 监测。
            </span>
          </div>
        </section>
        <button className="btn btn--primary btn--block" onClick={onWeek}>
          看一周曲线
          <ArrowRight size={15} strokeWidth={2} />
        </button>
      </div>
      <div className="drawer__foot">仅用于健康教育，不构成医疗建议。</div>
    </>
  )
}
