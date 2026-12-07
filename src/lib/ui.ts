/** 全局 UI 状态（不落盘）：抽屉、食材选择器、快速添加、悬停联动、提示条 */
import { create } from 'zustand'
import type { Finding } from './types'

export interface ToastItem {
  id: number
  text: string
  tone?: 'ok' | 'alert'
}

interface UiState {
  drawer: { open: boolean; finding: Finding | null; stability?: boolean }
  picker: { open: boolean; mealId: string | null; focusFoodId?: string }
  palette: boolean
  /** 首次启动引导：当前步骤只放内存，不落盘 */
  tour: { open: boolean; step: number }
  /** 悬停联动的 finding id */
  hover: string | null
  /** 移动端抽屉：meds / findings */
  mobilePanel: 'none' | 'meds' | 'findings'
  toasts: ToastItem[]

  openFinding: (finding: Finding) => void
  openStability: () => void
  closeDrawer: () => void
  openPicker: (mealId: string, focusFoodId?: string) => void
  closePicker: () => void
  setPalette: (open: boolean) => void
  openTour: () => void
  closeTour: () => void
  nextStep: () => void
  prevStep: () => void
  setHover: (id: string | null) => void
  setMobilePanel: (p: 'none' | 'meds' | 'findings') => void
  toast: (text: string, tone?: 'ok' | 'alert') => void
  dismissToast: (id: number) => void
}

let toastSeq = 0

export const useUI = create<UiState>((set) => ({
  drawer: { open: false, finding: null },
  picker: { open: false, mealId: null },
  palette: false,
  tour: { open: false, step: 0 },
  hover: null,
  mobilePanel: 'none',
  toasts: [],

  openFinding: (finding) => set({ drawer: { open: true, finding } }),
  openStability: () => set({ drawer: { open: true, finding: null, stability: true } }),
  closeDrawer: () => set({ drawer: { open: false, finding: null, stability: false } }),

  openPicker: (mealId, focusFoodId) =>
    set({ picker: { open: true, mealId, focusFoodId }, mobilePanel: 'none' }),
  closePicker: () => set({ picker: { open: false, mealId: null } }),

  setPalette: (open) => set({ palette: open }),

  openTour: () => set({ tour: { open: true, step: 0 } }),
  closeTour: () => set({ tour: { open: false, step: 0 } }),
  nextStep: () => set((s) => ({ tour: { ...s.tour, step: s.tour.step + 1 } })),
  prevStep: () => set((s) => ({ tour: { ...s.tour, step: Math.max(0, s.tour.step - 1) } })),

  setHover: (id) => set({ hover: id }),
  setMobilePanel: (p) => set({ mobilePanel: p }),

  toast: (text, tone = 'ok') => {
    const id = ++toastSeq
    set((s) => ({ toasts: [...s.toasts.slice(-2), { id, text, tone }] }))
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    }, 2400)
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
