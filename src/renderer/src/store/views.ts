import { create } from 'zustand'
import type { ViewState } from '@shared/types'

interface ViewsState {
  states: Record<string, ViewState>
  upsert: (s: ViewState) => void
  remove: (accountId: string) => void
  reset: (list: ViewState[]) => void
}

export const useViews = create<ViewsState>((set) => ({
  states: {},
  upsert: (s) => set((st) => ({ states: { ...st.states, [s.accountId]: s } })),
  remove: (id) =>
    set((st) => {
      const next = { ...st.states }
      delete next[id]
      return { states: next }
    }),
  reset: (list) => set({ states: Object.fromEntries(list.map((s) => [s.accountId, s])) })
}))
