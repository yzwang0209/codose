import { useEffect, useRef, useState } from 'react'
import { Command, HardDrive, Pill, Plus, ShieldAlert } from 'lucide-react'
import { useRoute, ROUTE_PATH } from './lib/router'
import type { Route } from './lib/router'
import { useMeals, useStore } from './lib/store'
import { useUI } from './lib/ui'
import { shouldShowTour } from './lib/onboarding'
import { DRUGS } from './data/drugs'
import { FOODS } from './data/foods'
import { RULES } from './data/rules'
import { BrandMark, Wordmark } from './components/Brand'
import { EvidenceDrawer } from './components/EvidenceDrawer'
import { FoodPicker } from './components/FoodPicker'
import { CommandPalette } from './components/CommandPalette'
import { Onboarding } from './components/Onboarding'
import { Toaster } from './components/Toast'
import { TodayPage } from './pages/Today'
import { MedsPage } from './pages/Meds'
import { WeekPage } from './pages/Week'
import { AboutPage } from './pages/About'
import { MEAL_SLOTS } from './lib/types'

const NAV: { route: Route; label: string }[] = [
  { route: 'today', label: '今日' },
  { route: 'meds', label: '用药' },
  { route: 'week', label: '一周' },
  { route: 'about', label: '关于' },
]

export function App() {
  const [route, navigate] = useRoute()
  const setPalette = useUI((s) => s.setPalette)
  const paletteOpen = useUI((s) => s.palette)
  const closeDrawer = useUI((s) => s.closeDrawer)
  const closePicker = useUI((s) => s.closePicker)

  const regimens = useStore((s) => s.regimens)
  const savedAt = useStore((s) => s.savedAt)
  const isDemo = useStore((s) => s.isDemo)
  const reset = useStore((s) => s.reset)
  const addMeal = useStore((s) => s.addMeal)
  const seenAt = useStore((s) => s.onboarding.seenAt)
  const replayOnboarding = useStore((s) => s.replayOnboarding)
  const openPicker = useUI((s) => s.openPicker)
  const openTour = useUI((s) => s.openTour)
  const tourOpen = useUI((s) => s.tour.open)
  const drawerOpen = useUI((s) => s.drawer.open)
  const pickerOpen = useUI((s) => s.picker.open)
  const toast = useUI((s) => s.toast)
  const meals = useMeals()
  const [confirmReset, setConfirmReset] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const exportSnapshot = useStore((s) => s.exportSnapshot)
  const importSnapshot = useStore((s) => s.importSnapshot)

  const onExport = () => {
    const blob = new Blob([exportSnapshot()], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'codose-' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    URL.revokeObjectURL(url)
    toast('已导出 JSON 备份', 'ok')
  }

  const onImport = async (file: File) => {
    const result = importSnapshot(await file.text())
    toast(result.ok ? '已导入备份' : '导入失败：' + result.error, result.ok ? 'ok' : 'alert')
  }

  /** 本次会话是否已经尝试过弹出引导，避免关掉后立刻又弹 */
  const tourAttempted = useRef(false)
  /**
   * 延迟弹出的 timer。
   * 不用 effect 的 cleanup 取消：StrictMode 会把 effect 跑两遍，
   * 第二遍执行前的 cleanup 会把真正要弹的那一次取消掉。
   */
  const tourTimer = useRef<number | null>(null)

  /* 首次启动引导：满足条件时延迟弹出，让首屏动画先跑完 */
  useEffect(() => {
    const should = shouldShowTour({
      seenAt,
      route,
      overlayOpen: drawerOpen || pickerOpen || paletteOpen || tourOpen,
      attempted: tourAttempted.current,
    })
    if (!should || tourTimer.current !== null) return
    tourAttempted.current = true
    tourTimer.current = window.setTimeout(() => {
      tourTimer.current = null
      openTour()
    }, 500)
  }, [seenAt, route, drawerOpen, pickerOpen, paletteOpen, tourOpen, openTour])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // 引导打开时，所有快捷键让位给引导自己处理
      if (tourOpen) return
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPalette(!paletteOpen)
      }
      if (e.key === 'Escape') {
        closeDrawer()
        closePicker()
        setPalette(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [paletteOpen, setPalette, closeDrawer, closePicker, tourOpen])

  useEffect(() => {
    document.title =
      route === 'today'
        ? '同服 CoDose · 今日'
        : route === 'meds'
          ? '同服 CoDose · 用药'
          : route === 'week'
            ? '同服 CoDose · 一周'
            : '同服 CoDose · 关于'
  }, [route])

  const quickMeal = () => {
    const used = new Set(meals.map((m) => m.slot))
    const next = MEAL_SLOTS.find((s) => !used.has(s.id)) ?? MEAL_SLOTS[2]
    const id = addMeal(next.id)
    if (id) openPicker(id)
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="page topbar__inner" style={{ maxWidth: 'var(--page-max)' }}>
          <a className="brand" href={ROUTE_PATH.today} aria-label="同服 CoDose 首页">
            <span className="brand__mark">
              <BrandMark size={24} />
            </span>
            <Wordmark />
            <span className="brand__sub">餐药冲突检查器</span>
          </a>

          <nav className="nav" aria-label="主导航">
            {NAV.map((item) => (
              <a
                key={item.route}
                className="nav__tab"
                href={ROUTE_PATH[item.route]}
                aria-current={route === item.route ? 'page' : undefined}
                onClick={() => closeDrawer()}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="topbar__tools">
            <button className="kbd" onClick={() => setPalette(true)} aria-label="快速添加，快捷键 Ctrl 加 K">
              <Command size={12} strokeWidth={2} />
              <span>K</span>
            </button>
          </div>
        </div>
      </header>

      <main style={{ flex: 1 }}>
        {route === 'today' ? <TodayPage /> : null}
        {route === 'meds' ? <MedsPage /> : null}
        {route === 'week' ? <WeekPage /> : null}
        {route === 'about' ? <AboutPage /> : null}
      </main>

      <footer className="foot">
        <div className="page foot__inner">
          <span className="foot__save">
            <HardDrive size={13} strokeWidth={1.9} />
            {savedAt ? `已保存在本机 · ${new Date(savedAt).toLocaleTimeString('zh-CN', { hour12: false })}` : '数据只存在本机浏览器'}
          </span>
          {isDemo ? <span className="tag tag--demo">示例数据</span> : null}
          <div className="foot__right">
            {confirmReset ? (
              <>
                <span style={{ color: 'var(--alert)' }}>清空后无法恢复</span>
                <button
                  className="btn btn--danger btn--sm"
                  onClick={() => {
                    reset()
                    setConfirmReset(false)
                    toast('已清空本机数据', 'alert')
                  }}
                >
                  确认清空
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => setConfirmReset(false)}>
                  取消
                </button>
              </>
            ) : (
              <>
                <button className="btn btn--quiet btn--sm" onClick={onExport}>
                  导出数据
                </button>
                <button className="btn btn--quiet btn--sm" onClick={() => fileRef.current?.click()}>
                  导入数据
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="application/json,.json"
                  hidden
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (file) void onImport(file)
                    e.target.value = ''
                  }}
                />
                <button className="btn btn--quiet btn--sm" onClick={() => setConfirmReset(true)}>
                  清空本机数据
                </button>
              </>
            )}
            <button
              className="btn btn--quiet btn--sm"
              onClick={() => {
                replayOnboarding()
                openTour()
              }}
            >
              重看引导
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10.5 }}>
              {DRUGS.length} 药 · {FOODS.length} 食 · {RULES.length} 规则
            </span>
          </div>
        </div>
      </footer>

      <div className="mobilebar" aria-label="快捷操作">
        <button className="mobilebar__btn" onClick={() => navigate('meds')}>
          <span className="mbicon">
            <Pill size={16} strokeWidth={1.9} />
          </span>
          用药
          <span className="n">{regimens.length}</span>
        </button>
        <button className="mobilebar__btn" onClick={quickMeal}>
          <span className="mbicon">
            <Plus size={16} strokeWidth={2.2} />
          </span>
          加一餐
          <span className="n">{meals.length}</span>
        </button>
        <button
          className="mobilebar__btn"
          onClick={() => {
            document.getElementById('findings')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
          }}
        >
          <span className="mbicon">
            <ShieldAlert size={16} strokeWidth={1.9} />
          </span>
          看冲突
          <span className="n">↓</span>
        </button>
      </div>

      <EvidenceDrawer />
      <FoodPicker />
      <CommandPalette />
      <Onboarding />
      <Toaster />
    </div>
  )
}
