import { app } from 'electron'
import { join } from 'node:path'
import Store from 'electron-store'
import { DEFAULT_GROUP_ID } from '@shared/constants'
import type {
  Account,
  AccountGroup,
  ActivityNotification,
  DownloadRecord,
  Settings,
  WindowState
} from '@shared/types'

interface Schema {
  groups: AccountGroup[]
  accounts: Account[]
  settings: Settings
  windowState: WindowState
  downloads: DownloadRecord[]
  notifications: ActivityNotification[]
}

const MAX_HISTORY = 50
let store: Store<Schema> | null = null

const DEFAULT_GROUPS: AccountGroup[] = [
  {
    id: DEFAULT_GROUP_ID,
    name: '默认空间组',
    color: '#4f46e5',
    description: '日常使用的 Muse 账号',
    order: 0
  }
]

/** 必须在 app ready 之后、且 userData 路径确定之后调用 */
function getStore(): Store<Schema> {
  if (!store) {
    store = new Store<Schema>({
      name: 'config',
      defaults: {
        groups: DEFAULT_GROUPS,
        accounts: [],
        settings: {
          downloadRoot: join(app.getPath('downloads'), 'MuseLauncher'),
          restoreOnStartup: true,
          notifyOnDownload: true,
          theme: 'light',
          autoSleepMinutes: 30,
          skipSleepWhenBusy: true,
          enableActivityAlerts: true,
          expiryWarnDays: 7,
          groupGridPrefs: {},
          gridZoom: 0,
          gridTall: true
        },
        windowState: { detached: {}, openAccountIds: [] },
        downloads: [],
        notifications: []
      }
    })
  }
  return store
}

export const db = {
  getGroups: (): AccountGroup[] => {
    const raw = getStore().get('groups')
    if (!Array.isArray(raw) || raw.length === 0) {
      getStore().set('groups', DEFAULT_GROUPS)
      return DEFAULT_GROUPS
    }
    return raw
  },
  setGroups: (v: AccountGroup[]): void => getStore().set('groups', v),

  getAccounts: (): Account[] => {
    const groups = db.getGroups()
    const validIds = new Set(groups.map((g) => g.id))
    const fallbackGroup = groups[0].id
    return (getStore().get('accounts') ?? []).map((a) => ({
      ...a,
      groupId: a.groupId && validIds.has(a.groupId) ? a.groupId : fallbackGroup,
      stickyColor: a.stickyColor ?? (a.note ? 'amber' : 'none'),
      stickyNote: a.stickyNote ?? a.note ?? '',
      watchActivity: a.watchActivity ?? true
    }))
  },
  setAccounts: (v: Account[]): void => getStore().set('accounts', v),

  getSettings: (): Settings => {
    const raw = getStore().get('settings')
    return {
      downloadRoot: raw.downloadRoot || join(app.getPath('downloads'), 'MuseLauncher'),
      restoreOnStartup: raw.restoreOnStartup ?? true,
      notifyOnDownload: raw.notifyOnDownload ?? true,
      theme: raw.theme ?? 'light',
      autoSleepMinutes: raw.autoSleepMinutes ?? 30,
      skipSleepWhenBusy: raw.skipSleepWhenBusy ?? true,
      enableActivityAlerts: raw.enableActivityAlerts ?? true,
      expiryWarnDays: raw.expiryWarnDays ?? 7,
      groupGridPrefs: raw.groupGridPrefs ?? {},
      gridZoom: raw.gridZoom ?? 0,
      gridTall: raw.gridTall ?? true
    }
  },
  setSettings: (v: Settings): void => getStore().set('settings', v),

  getWindowState: (): WindowState => getStore().get('windowState'),
  patchWindowState: (patch: Partial<WindowState>): void =>
    getStore().set('windowState', { ...getStore().get('windowState'), ...patch }),

  getDownloads: (): DownloadRecord[] => getStore().get('downloads') ?? [],
  upsertDownload: (record: DownloadRecord): DownloadRecord[] => {
    const list = db.getDownloads()
    const idx = list.findIndex((r) => r.id === record.id)
    const next =
      idx >= 0
        ? list.map((r, i) => (i === idx ? record : r))
        : [record, ...list].slice(0, MAX_HISTORY)
    getStore().set('downloads', next)
    return next
  },
  clearFinishedDownloads: (): DownloadRecord[] => {
    const next = db.getDownloads().filter((r) => r.state === 'progressing')
    getStore().set('downloads', next)
    return next
  },

  getNotifications: (): ActivityNotification[] => getStore().get('notifications') ?? [],
  pushNotification: (n: ActivityNotification): ActivityNotification[] => {
    const next = [n, ...db.getNotifications()].slice(0, MAX_HISTORY)
    getStore().set('notifications', next)
    return next
  },
  markNotificationRead: (id: string): ActivityNotification[] => {
    const next = db.getNotifications().map((n) => (n.id === id ? { ...n, read: true } : n))
    getStore().set('notifications', next)
    return next
  },
  markAccountNotificationsRead: (accountId: string): ActivityNotification[] => {
    const next = db
      .getNotifications()
      .map((n) => (n.accountId === accountId ? { ...n, read: true } : n))
    getStore().set('notifications', next)
    return next
  },
  markAllNotificationsRead: (): ActivityNotification[] => {
    const next = db.getNotifications().map((n) => ({ ...n, read: true }))
    getStore().set('notifications', next)
    return next
  },
  clearNotifications: (): ActivityNotification[] => {
    getStore().set('notifications', [])
    return []
  }
}
