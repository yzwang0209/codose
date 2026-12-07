import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Utensils } from 'lucide-react'
import { DESKTOP_MIN_WIDTH, stepsFor } from '../lib/onboarding'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'

/** 断点判断：与 CSS 里三栏折叠的阈值一致 */
function useMinWidth(px: number): boolean {
  const [match, setMatch] = useState(() =>
    typeof window === 'undefined' ? true : window.matchMedia(`(min-width: ${px}px)`).matches,
  )
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${px}px)`)
    const onChange = () => setMatch(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [px])
  return match
}

export function Onboarding() {
  const open = useUI((s) => s.tour.open)
  const rawStep = useUI((s) => s.tour.step)
  const closeTour = useUI((s) => s.closeTour)
  const nextStep = useUI((s) => s.nextStep)
  const prevStep = useUI((s) => s.prevStep)
  const finishOnboarding = useStore((s) => s.finishOnboarding)

  const isDesktop = useMinWidth(DESKTOP_MIN_WIDTH)
  const steps = stepsFor(isDesktop)
  // 窗口跨断点时步数会变（5 → 3），越界就落到最后一页
  const step = Math.min(rawStep, steps.length - 1)
  const data = steps[step]
  const isLast = step === steps.length - 1

  const ref = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)

  const finish = (outcome: 'done' | 'skipped') => {
    finishOnboarding(outcome)
    closeTour()
  }

  /* 打开时的准备：锁滚动、移焦点；关闭时归还 */
  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const t = window.setTimeout(() => primaryRef.current?.focus(), 60)
    return () => {
      window.clearTimeout(t)
      document.body.style.overflow = prevOverflow
    }
  }, [open])

  /* 键盘：← → 切换，Esc 跳过。Enter 交给按钮自身的默认行为 */
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        finish('skipped')
        return
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault()
        if (isLast) finish('done')
        else nextStep()
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault()
        prevStep()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
    // finish / nextStep 每次渲染都是新函数，用依赖列表会反复绑定；内部状态由 zustand 保证最新
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isLast, nextStep, prevStep])

  /* 焦点陷阱：Tab 只在卡片内循环 */
  useEffect(() => {
    if (!open) return
    const root = ref.current
    if (!root) return
    const selector = 'button:not([disabled]), [href], input, [tabindex]:not([tabindex="-1"])'
    const onTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      const list = Array.from(root.querySelectorAll<HTMLElement>(selector))
      if (list.length === 0) return
      const first = list[0]
      const last = list[list.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onTab)
    return () => document.removeEventListener('keydown', onTab)
  }, [open])

  if (!open) return null

  return (
    <>
      <div className="tour__scrim" aria-hidden />
      <div
        className="tour"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        ref={ref}
      >
        <div className="tour__media" data-plain={data.image ? undefined : 'true'}>
          {data.image ? (
            <img
              src={`${import.meta.env.BASE_URL}onboarding/${data.image}`}
              alt={`界面示意：${data.title}`}
              loading="eager"
              decoding="async"
            />
          ) : (
            <div className="tour__glyph" aria-hidden>
              <Utensils size={44} strokeWidth={1.3} />
            </div>
          )}
        </div>

        <div className="tour__content">
          <div className="tour__head">
            <span className="tour__count">
              {step + 1} / {steps.length}
            </span>
            <div className="tour__dots" aria-hidden>
              {steps.map((s, i) => (
                <i key={s.id} data-on={i === step} />
              ))}
            </div>
          </div>
          <h2 id="tour-title" className="tour__title" aria-live="polite">
            {data.title}
          </h2>
          <p className="tour__body">{data.body}</p>
        </div>

        <div className="tour__actions">
          <button
            type="button"
            className="btn btn--quiet btn--sm"
            onClick={() => finish('skipped')}
          >
            跳过
          </button>

          <div className="tour__nav">
            <button
              type="button"
              className="btn btn--ghost btn--sm"
              onClick={prevStep}
              disabled={step === 0}
              aria-label="上一步"
            >
              <ChevronLeft size={14} strokeWidth={2} />
              上一步
            </button>
            <button
              type="button"
              className="btn btn--primary btn--sm"
              onClick={() => (isLast ? finish('done') : nextStep())}
              ref={primaryRef}
            >
              {isLast ? '开始使用' : '下一步'}
              {isLast ? null : <ChevronRight size={14} strokeWidth={2} />}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
