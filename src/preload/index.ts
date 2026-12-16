import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC, type ShortcutEvent } from '@shared/ipc-channels'
import type {
  Account,
  AccountGroup,
  AccountGroupInput,
  AccountInput,
  AccountMenuAction,
  ActivityNotification,
  Bootstrap,
  Bounds,
  DownloadEvent,
  DownloadRecord,
  ExportBundle,
  GroupMenuAction,
  ImportSummary,
  NavAction,
  Settings,
  ViewState,
  WindowFullscreenState
} from '@shared/types'

/** 订阅主进程事件，返回取消订阅函数 */
function on<T>(channel: string, cb: (payload: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, payload: T): void => cb(payload)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api = {
  platform: process.platform,
  bootstrap: (): Promise<Bootstrap> => ipcRenderer.invoke(IPC.appGetBootstrap),

  groups: {
    list: (): Promise<AccountGroup[]> => ipcRenderer.invoke(IPC.groupsList),
    create: (input: AccountGroupInput): Promise<AccountGroup> =>
      ipcRenderer.invoke(IPC.groupsCreate, input),
    update: (id: string, patch: Partial<AccountGroupInput>): Promise<AccountGroup | undefined> =>
      ipcRenderer.invoke(IPC.groupsUpdate, id, patch),
    remove: (id: string): Promise<boolean> => ipcRenderer.invoke(IPC.groupsDelete, id),
    reorder: (ids: string[]): Promise<void> => ipcRenderer.invoke(IPC.groupsReorder, ids),
    showContextMenu: (groupId: string): void => ipcRenderer.send(IPC.groupsContextMenu, groupId),
    onChanged: (cb: (list: AccountGroup[]) => void) => on(IPC.groupsChanged, cb),
    onMenuAction: (cb: (p: { action: GroupMenuAction; groupId: string }) => void) =>
      on(IPC.groupsMenuAction, cb)
  },

  accounts: {
    list: (): Promise<Account[]> => ipcRenderer.invoke(IPC.accountsList),
    create: (input: AccountInput): Promise<Account> => ipcRenderer.invoke(IPC.accountsCreate, input),
    update: (id: string, patch: Partial<AccountInput>): Promise<Account | undefined> =>
      ipcRenderer.invoke(IPC.accountsUpdate, id, patch),
    remove: (id: string, clearData: boolean): Promise<void> =>
      ipcRenderer.invoke(IPC.accountsDelete, id, clearData),
    reorder: (ids: string[]): Promise<void> => ipcRenderer.invoke(IPC.accountsReorder, ids),
    move: (accountId: string, targetGroupId: string, beforeAccountId?: string): Promise<void> =>
      ipcRenderer.invoke(IPC.accountsMove, accountId, targetGroupId, beforeAccountId),
    showContextMenu: (id: string): void => ipcRenderer.send(IPC.accountsContextMenu, id),
    onChanged: (cb: (list: Account[]) => void) => on(IPC.accountsChanged, cb),
    onMenuAction: (cb: (p: { action: AccountMenuAction; accountId: string }) => void) =>
      on(IPC.accountsMenuAction, cb)
  },

  view: {
    activate: (id: string): void => ipcRenderer.send(IPC.viewActivate, id),
    wake: (id: string): void => ipcRenderer.send(IPC.viewWake, id),
    unload: (id: string): void => ipcRenderer.send(IPC.viewUnload, id),
    clearUnread: (id: string): void => ipcRenderer.send(IPC.viewClearUnread, id),
    setBounds: (b: Bounds): void => ipcRenderer.send(IPC.viewSetBounds, b),
    setGridSlots: (slots: Record<string, Bounds> | null, zoomFactor?: number): void =>
      ipcRenderer.send(IPC.viewSetGridSlots, slots, zoomFactor),
    setVisible: (visible: boolean): void => ipcRenderer.send(IPC.viewSetVisible, visible),
    navigate: (id: string, action: NavAction): void => ipcRenderer.send(IPC.viewNavigate, id, action),
    detach: (id: string): void => ipcRenderer.send(IPC.viewDetach, id),
    attach: (id: string): void => ipcRenderer.send(IPC.viewAttach, id),
    focusGroupOnly: (groupId: string): Promise<{ woke: number; slept: number }> =>
      ipcRenderer.invoke(IPC.viewFocusGroupOnly, groupId),
    sleepIdleNow: (): Promise<number> => ipcRenderer.invoke(IPC.viewSleepIdleNow),
    wakeAll: (accountIds: string[]): Promise<number> =>
      ipcRenderer.invoke(IPC.viewWakeAll, accountIds),
    getStates: (): Promise<ViewState[]> => ipcRenderer.invoke(IPC.viewGetStates),
    onStateChanged: (cb: (s: ViewState) => void) => on(IPC.viewStateChanged, cb),
    onRemoved: (cb: (accountId: string) => void) => on(IPC.viewRemoved, cb),
    onActiveChanged: (cb: (id: string | undefined) => void) => on(IPC.viewActiveChanged, cb),
    onAutoSleptChanged: (cb: (ids: string[]) => void) => on(IPC.viewAutoSleptChanged, cb)
  },

  settings: {
    get: (): Promise<Settings> => ipcRenderer.invoke(IPC.settingsGet),
    update: (patch: Partial<Settings>): Promise<Settings> =>
      ipcRenderer.invoke(IPC.settingsUpdate, patch),
    onChanged: (cb: (s: Settings) => void) => on(IPC.settingsChanged, cb),
    pickDownloadRoot: (): Promise<string | null> =>
      ipcRenderer.invoke(IPC.settingsPickDownloadRoot),
    /** 打开下载目录；不传 accountId 则打开根目录 */
    openDownloadDir: (accountId?: string): void => ipcRenderer.send(IPC.openPath, accountId),
    showItemInFolder: (filePath: string): void => ipcRenderer.send(IPC.showItemInFolder, filePath)
  },

  config: {
    exportToFile: (opts: { includeSticky: boolean; includeSettings: boolean }): Promise<string | null> =>
      ipcRenderer.invoke(IPC.configExport, opts),
    pickImportFile: (): Promise<{ bundle?: ExportBundle; error?: string } | null> =>
      ipcRenderer.invoke(IPC.configPickImport),
    applyImport: (bundle: ExportBundle): Promise<ImportSummary> =>
      ipcRenderer.invoke(IPC.configApplyImport, bundle)
  },

  downloads: {
    list: (): Promise<DownloadRecord[]> => ipcRenderer.invoke(IPC.downloadsList),
    clearFinished: (): Promise<DownloadRecord[]> => ipcRenderer.invoke(IPC.downloadsClear),
    onUpdated: (cb: (list: DownloadRecord[]) => void) => on(IPC.downloadsUpdated, cb)
  },

  notifications: {
    markRead: (id: string): Promise<ActivityNotification[]> =>
      ipcRenderer.invoke(IPC.notificationsMarkRead, id),
    markAllRead: (): Promise<ActivityNotification[]> =>
      ipcRenderer.invoke(IPC.notificationsMarkAllRead),
    clear: (): Promise<ActivityNotification[]> => ipcRenderer.invoke(IPC.notificationsClear),
    onUpdated: (cb: (list: ActivityNotification[]) => void) => on(IPC.notificationsUpdated, cb)
  },

  window: {
    toggleFullscreen: (): void => ipcRenderer.send(IPC.windowToggleFullscreen),
    setFullscreen: (flag: boolean): void => ipcRenderer.send(IPC.windowSetFullscreen, flag),
    onFullscreenChanged: (cb: (state: WindowFullscreenState) => void) =>
      on(IPC.windowFullscreenChanged, cb)
  },

  onDownloadDone: (cb: (e: DownloadEvent) => void) => on(IPC.downloadDone, cb),
  onShortcut: (cb: (e: ShortcutEvent) => void) => on(IPC.appShortcut, cb)
}

export type Api = typeof api

contextBridge.exposeInMainWorld('api', api)
