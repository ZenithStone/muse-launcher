import { create } from 'zustand'
import type {
  Account,
  AccountGroup,
  ActivityNotification,
  DownloadRecord,
  Settings
} from '@shared/types'

interface AccountsState {
  groups: AccountGroup[]
  accounts: Account[]
  activeId?: string
  settings?: Settings
  downloads: DownloadRecord[]
  notifications: ActivityNotification[]
  autoSleptIds: string[]
  setGroups: (list: AccountGroup[]) => void
  setAccounts: (list: Account[]) => void
  setActiveId: (id?: string) => void
  setSettings: (s: Settings) => void
  setDownloads: (list: DownloadRecord[]) => void
  setNotifications: (list: ActivityNotification[]) => void
  setAutoSleptIds: (ids: string[]) => void
}

export const useAccounts = create<AccountsState>((set) => ({
  groups: [],
  accounts: [],
  activeId: undefined,
  settings: undefined,
  downloads: [],
  notifications: [],
  autoSleptIds: [],
  setGroups: (groups) => set({ groups }),
  setAccounts: (accounts) => set({ accounts }),
  setActiveId: (activeId) => set({ activeId }),
  setSettings: (settings) => set({ settings }),
  setDownloads: (downloads) => set({ downloads }),
  setNotifications: (notifications) => set({ notifications }),
  setAutoSleptIds: (autoSleptIds) => set({ autoSleptIds })
}))
