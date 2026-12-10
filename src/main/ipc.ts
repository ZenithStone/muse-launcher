import {
  BrowserWindow,
  dialog,
  ipcMain,
  Menu,
  shell,
  type IpcMainEvent,
  type IpcMainInvokeEvent
} from 'electron'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { DEFAULT_GROUP_ID } from '@shared/constants'
import { IPC } from '@shared/ipc-channels'
import type {
  AccountGroupInput,
  AccountInput,
  Bootstrap,
  Bounds,
  ExportBundle,
  GroupMenuAction,
  NavAction,
  Settings
} from '@shared/types'
import { accountEvents, accountService, groupService } from './account-service'
import { accountDownloadDir, clearAccountData } from './session-manager'
import { db } from './store'
import { viewManager } from './view-manager'
import {
  applyThemeToWindows,
  broadcast,
  setWindowFullScreen,
  toggleWindowFullScreen
} from './window-manager'

function hostOf(e: IpcMainEvent | IpcMainInvokeEvent): BrowserWindow | null {
  return BrowserWindow.fromWebContents(e.sender)
}

function openDownloadDir(accountId?: string): void {
  const dir = accountId ? accountDownloadDir(accountId) : db.getSettings().downloadRoot
  mkdirSync(dir, { recursive: true })
  void shell.openPath(dir)
}

export function registerIpc(): void {
  accountEvents.on('changed', (list) => broadcast(IPC.accountsChanged, list))
  accountEvents.on('groupsChanged', (list) => broadcast(IPC.groupsChanged, list))

  // ---------- 应用 ----------
  ipcMain.handle(IPC.appGetBootstrap, (): Bootstrap => ({
    groups: groupService.list(),
    accounts: accountService.list(),
    settings: db.getSettings(),
    states: viewManager.getStates(),
    downloads: db.getDownloads(),
    notifications: db.getNotifications(),
    autoSleptIds: viewManager.getAutoSleptIds(),
    activeId: viewManager.getActiveId()
  }))

  // ---------- 分组 ----------
  ipcMain.handle(IPC.groupsList, () => groupService.list())
  ipcMain.handle(IPC.groupsCreate, (_e, input: AccountGroupInput) => groupService.create(input))
  ipcMain.handle(IPC.groupsUpdate, (_e, id: string, patch: Partial<AccountGroupInput>) =>
    groupService.update(id, patch)
  )
  ipcMain.handle(IPC.groupsDelete, (_e, id: string) => groupService.remove(id))
  ipcMain.handle(IPC.groupsReorder, (_e, ids: string[]) => groupService.reorder(ids))
  ipcMain.on(IPC.groupsContextMenu, (e, groupId: string) => {
    const host = hostOf(e)
    const grp = groupService.list().find((g) => g.id === groupId)
    if (!host || !grp) return
    const isDefault = grp.id === DEFAULT_GROUP_ID
    const count = accountService.list().filter((a) => a.groupId === groupId).length
    const send = (action: GroupMenuAction) => () =>
      e.sender.send(IPC.groupsMenuAction, { action, groupId })

    Menu.buildFromTemplate([
      { label: '一键分屏查看本组', enabled: count > 0, click: send('openGrid') },
      { label: '仅唤醒本组 · 休眠其他组', enabled: count > 0, click: send('focusGroupOnly') },
      { type: 'separator' },
      { label: '在此分组新建空间…', click: send('newAccount') },
      { label: '编辑分组（改名 / 换色）…', click: send('edit') },
      { type: 'separator' },
      {
        label: isDefault ? '默认兜底分组（不可删除）' : '删除分组…',
        enabled: !isDefault,
        click: send('delete')
      }
    ]).popup({ window: host })
  })

  // ---------- 账号 ----------
  ipcMain.handle(IPC.accountsList, () => accountService.list())
  ipcMain.handle(IPC.accountsCreate, (_e, input: AccountInput) => {
    const acc = accountService.create(input)
    viewManager.activate(acc.id)
    return acc
  })
  ipcMain.handle(IPC.accountsUpdate, (_e, id: string, patch: Partial<AccountInput>) => {
    const acc = accountService.update(id, patch)
    if (acc && patch.name) {
      for (const w of BrowserWindow.getAllWindows()) {
        if (viewManager.accountOfHost(w) === id && w.getTitle() !== acc.name) w.setTitle(acc.name)
      }
    }
    return acc
  })
  ipcMain.handle(IPC.accountsDelete, async (_e, id: string, clearData: boolean) => {
    viewManager.unload(id)
    if (clearData) await clearAccountData(id)
    accountService.remove(id)
    const ws = db.getWindowState()
    const detached = { ...ws.detached }
    delete detached[id]
    db.patchWindowState({ detached })
  })
  ipcMain.handle(IPC.accountsReorder, (_e, ids: string[]) => accountService.reorder(ids))
  ipcMain.handle(
    IPC.accountsMove,
    (_e, accountId: string, targetGroupId: string, beforeAccountId?: string) =>
      accountService.move(accountId, targetGroupId, beforeAccountId)
  )

  ipcMain.on(IPC.accountsContextMenu, (e, id: string) => {
    const host = hostOf(e)
    const acc = accountService.get(id)
    if (!host || !acc) return
    const loaded = viewManager.hasView(id)
    const detached = viewManager.getStates().find((s) => s.accountId === id)?.detached ?? false
    const sendAction = (action: 'edit' | 'delete') => () =>
      e.sender.send(IPC.accountsMenuAction, { action, accountId: id })

    Menu.buildFromTemplate([
      { label: '进入专注舞台', click: () => viewManager.activate(id) },
      detached
        ? { label: '收回到主窗口', click: () => viewManager.attach(id) }
        : { label: '剥离为独立窗口', click: () => viewManager.detach(id) },
      { label: '刷新页面', enabled: loaded, click: () => viewManager.navigate(id, 'reload') },
      { label: '休眠并释放内存', enabled: loaded, click: () => viewManager.unload(id) },
      { type: 'separator' },
      { label: '打开下载文件夹', click: () => openDownloadDir(id) },
      { label: '编辑便利贴 / 分组 / 到期日…', click: sendAction('edit') },
      { type: 'separator' },
      { label: '移除账号…', click: sendAction('delete') }
    ]).popup({ window: host })
  })

  // ---------- 视图与分屏 ----------
  ipcMain.handle(IPC.viewGetStates, () => viewManager.getStates())
  ipcMain.on(IPC.viewActivate, (_e, id: string) => viewManager.activate(id))
  ipcMain.on(IPC.viewWake, (_e, id: string) => viewManager.wake(id))
  ipcMain.on(IPC.viewUnload, (_e, id: string) => viewManager.unload(id, false))
  ipcMain.on(IPC.viewClearUnread, (_e, id: string) => viewManager.clearUnread(id))
  ipcMain.on(IPC.viewSetBounds, (e, b: Bounds) => {
    const host = hostOf(e)
    if (host) viewManager.setBounds(host, b)
  })
  ipcMain.on(
    IPC.viewSetGridSlots,
    (_e, slots: Record<string, Bounds> | null, zoomFactor?: number) =>
      viewManager.setGridSlots(slots, zoomFactor)
  )
  ipcMain.on(IPC.windowToggleFullscreen, (e) => {
    const host = hostOf(e)
    if (host) toggleWindowFullScreen(host)
  })
  ipcMain.on(IPC.windowSetFullscreen, (e, flag: boolean) => {
    const host = hostOf(e)
    if (host) setWindowFullScreen(host, flag)
  })
  ipcMain.on(IPC.viewSetVisible, (e, visible: boolean) => {
    const host = hostOf(e)
    if (host) viewManager.setHostVisible(host, visible)
  })
  ipcMain.on(IPC.viewNavigate, (_e, id: string, action: NavAction) =>
    viewManager.navigate(id, action)
  )
  ipcMain.on(IPC.viewDetach, (_e, id: string) => viewManager.detach(id))
  ipcMain.on(IPC.viewAttach, (_e, id: string) => viewManager.attach(id))
  ipcMain.handle(IPC.viewFocusGroupOnly, (_e, groupId: string) =>
    viewManager.focusGroupOnly(groupId)
  )
  ipcMain.handle(IPC.viewSleepIdleNow, () => viewManager.sleepIdle(true))
  ipcMain.handle(IPC.viewWakeAll, (_e, accountIds: string[]) => viewManager.wakeBatch(accountIds))

  // ---------- 设置与一键搬家导入导出 ----------
  ipcMain.handle(IPC.settingsGet, () => db.getSettings())
  ipcMain.handle(IPC.settingsUpdate, (_e, patch: Partial<Settings>) => {
    const prev = db.getSettings()
    const next: Settings = {
      ...prev,
      ...patch,
      groupGridPrefs: patch.groupGridPrefs
        ? { ...prev.groupGridPrefs, ...patch.groupGridPrefs }
        : prev.groupGridPrefs
    }
    db.setSettings(next)
    if (patch.theme && patch.theme !== prev.theme) {
      applyThemeToWindows(next.theme)
      viewManager.applyTheme(next.theme)
    }
    broadcast(IPC.settingsChanged, next)
    return next
  })
  ipcMain.handle(IPC.settingsPickDownloadRoot, async (e) => {
    const host = hostOf(e)
    const opts: Electron.OpenDialogOptions = {
      title: '选择下载根目录',
      defaultPath: db.getSettings().downloadRoot,
      properties: ['openDirectory', 'createDirectory']
    }
    const r = host ? await dialog.showOpenDialog(host, opts) : await dialog.showOpenDialog(opts)
    return r.canceled ? null : r.filePaths[0]
  })

  ipcMain.handle(
    IPC.configExport,
    async (e, opts: { includeSticky: boolean; includeSettings: boolean }) => {
      const host = hostOf(e)
      const d = new Date()
      const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const saveOpts: Electron.SaveDialogOptions = {
        title: '导出 Muse 账号配置搬家包（不含密码与 Cookie）',
        defaultPath: `muse-launcher-backup-${dateStr}.json`,
        filters: [{ name: 'JSON 配置文件', extensions: ['json'] }]
      }
      const r = host
        ? await dialog.showSaveDialog(host, saveOpts)
        : await dialog.showSaveDialog(saveOpts)
      if (r.canceled || !r.filePath) return null
      const bundle = accountService.buildExportBundle(opts)
      writeFileSync(r.filePath, JSON.stringify(bundle, null, 2), 'utf-8')
      return r.filePath
    }
  )

  ipcMain.handle(IPC.configPickImport, async (e) => {
    const host = hostOf(e)
    const openOpts: Electron.OpenDialogOptions = {
      title: '选择 Muse 账号配置文件 (.json)',
      filters: [{ name: 'JSON 配置文件', extensions: ['json'] }],
      properties: ['openFile']
    }
    const r = host
      ? await dialog.showOpenDialog(host, openOpts)
      : await dialog.showOpenDialog(openOpts)
    if (r.canceled || !r.filePaths[0]) return null
    try {
      const parsed = JSON.parse(readFileSync(r.filePaths[0], 'utf-8')) as ExportBundle
      if (!parsed || !Array.isArray(parsed.accounts)) {
        return { error: '文件格式无效，请选择本应用导出的 JSON 配置文件' }
      }
      return { bundle: parsed }
    } catch {
      return { error: '无法解析 JSON 文件，请检查文件是否损坏' }
    }
  })

  ipcMain.handle(IPC.configApplyImport, (_e, bundle: ExportBundle) => {
    const summary = accountService.applyImportBundle(bundle)
    broadcast(IPC.settingsChanged, db.getSettings())
    return summary
  })

  ipcMain.on(IPC.openPath, (_e, accountId?: string) => openDownloadDir(accountId))
  ipcMain.on(IPC.showItemInFolder, (_e, filePath: string) => {
    if (filePath) shell.showItemInFolder(filePath)
  })

  // ---------- 下载记录 ----------
  ipcMain.handle(IPC.downloadsList, () => db.getDownloads())
  ipcMain.handle(IPC.downloadsClear, () => {
    const next = db.clearFinishedDownloads()
    broadcast(IPC.downloadsUpdated, next)
    return next
  })

  // ---------- 动静通知中心 ----------
  ipcMain.handle(IPC.notificationsMarkRead, (_e, id: string) => {
    const next = db.markNotificationRead(id)
    broadcast(IPC.notificationsUpdated, next)
    return next
  })
  ipcMain.handle(IPC.notificationsMarkAllRead, () => {
    const next = db.markAllNotificationsRead()
    for (const st of viewManager.getStates()) {
      if (st.unreadEvents > 0) viewManager.clearUnread(st.accountId)
    }
    broadcast(IPC.notificationsUpdated, next)
    return next
  })
  ipcMain.handle(IPC.notificationsClear, () => {
    const next = db.clearNotifications()
    broadcast(IPC.notificationsUpdated, next)
    return next
  })
}
