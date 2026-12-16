import { BrowserWindow, WebContentsView } from 'electron'
import { randomUUID } from 'node:crypto'
import { MUSE_URL, THEME_CHROME, isInAppUrl } from '@shared/constants'
import { IPC } from '@shared/ipc-channels'
import type { ActivityNotification, Bounds, NavAction, ThemeMode, ViewState } from '@shared/types'
import { accountService } from './account-service'
import {
  ACTIVITY_PREFIX,
  isMeaningfulTitleChange,
  MUSE_ACTIVITY_WATCHER_SCRIPT,
  type MuseActivityPayload
} from './activity-watcher'
import { applyNavigationGuard } from './navigation-guard'
import { notifyActivity } from './notifications'
import { getAccountSession } from './session-manager'
import { bindShortcuts } from './shortcuts'
import { db } from './store'
import {
  broadcast,
  createDetachedWindow,
  getDetachedWindow,
  getMainWindow,
  isWindowImmersive
} from './window-manager'

interface Entry {
  view: WebContentsView
  host: BrowserWindow
  state: ViewState
  createdAt: number
  lastStopLoadingAt: number
  lastAlertAt: number
  lastTitle: string
}

const entries = new Map<string, Entry>()
/** 记录哪些账号是由“闲置自动休眠”关闭的，用于前端显示专属提示 */
const autoSleptIds = new Set<string>()
let activeId: string | undefined
/** 主窗口单页内容区位置 */
let mainBounds: Bounds = { x: 0, y: 0, width: 0, height: 0 }
/**
 * 主窗口分屏模式槽位映射：
 * - null 表示处于单页专注模式
 * - Record<accountId, Bounds> 表示处于分屏监控墙模式，仅展示可见槽位中的在线账号
 */
let gridSlots: Record<string, Bounds> | null = null
/** 当前分屏墙使用的原生网页缩放因子（单页/独立窗口恒为 1.0） */
let gridZoomFactor = 1.0
/** 每个壳窗口上报的单页内容区位置 */
const hostBounds = new WeakMap<BrowserWindow, Bounds>()
/** 壳窗口是否有弹窗/抽屉/Bento总览打开 */
const hostHidden = new WeakMap<BrowserWindow, boolean>()
let sleepTimer: NodeJS.Timeout | null = null

function push(entry: Entry): void {
  broadcast(IPC.viewStateChanged, entry.state)
}

function pushAutoSlept(): void {
  broadcast(IPC.viewAutoSleptChanged, [...autoSleptIds])
}

function persistOpenState(): void {
  db.patchWindowState({ openAccountIds: [...entries.keys()], activeId })
}

function applyZoomIfNeeded(entry: Entry, factor: number): void {
  const wc = entry.view.webContents
  if (wc.isDestroyed()) return
  const clamped = Math.min(1.5, Math.max(0.35, factor))
  if (Math.abs(wc.getZoomFactor() - clamped) > 0.005) {
    wc.setZoomFactor(clamped)
  }
}

/** 统一计算并刷新某个壳窗口里所有视图的可见性、圆角、缩放与位置 */
function layout(host: BrowserWindow): void {
  if (host.isDestroyed()) return
  const main = getMainWindow()
  const hidden = hostHidden.get(host) ?? false

  // 主窗口分屏监控墙模式：按可视裁剪槽位摆放多个 WebContentsView 并套用清晰矢量缩放
  if (host === main && gridSlots !== null) {
    for (const [id, e] of entries) {
      if (e.host !== host) continue
      const slot = gridSlots[id]
      const shouldShow = !hidden && !!slot && slot.width > 0 && slot.height > 0
      if (shouldShow && slot) {
        applyZoomIfNeeded(e, gridZoomFactor)
        e.view.setBorderRadius(12)
        e.view.setBounds(slot)
        e.state.lastActiveAt = Date.now()
      }
      e.view.setVisible(shouldShow)
    }
    return
  }

  // 单页专注模式 / 独立窗口模式：自动恢复 100% 原始缩放比例
  const bounds = hostBounds.get(host) ?? (host === main ? mainBounds : undefined)
  const radius = isWindowImmersive(host) ? 0 : 16
  for (const [id, e] of entries) {
    if (e.host !== host) continue
    const shouldShow = !hidden && (host !== main || id === activeId)
    if (shouldShow) applyZoomIfNeeded(e, 1.0)
    if (bounds && bounds.width > 0) {
      e.view.setBorderRadius(radius)
      e.view.setBounds(bounds)
    }
    e.view.setVisible(shouldShow)
  }
}

function isAccountVisibleToUser(accountId: string, entry: Entry): boolean {
  const host = entry.host
  if (host.isDestroyed() || host.isMinimized() || !host.isFocused()) return false
  if (hostHidden.get(host)) return false
  const main = getMainWindow()
  if (host === main) {
    if (gridSlots !== null) return !!gridSlots[accountId]
    return activeId === accountId
  }
  return true
}

function updateNav(entry: Entry): void {
  const wc = entry.view.webContents
  if (wc.isDestroyed()) return
  entry.state.url = wc.getURL()
  entry.state.title = wc.getTitle()
  entry.state.canGoBack = wc.navigationHistory.canGoBack()
  entry.state.canGoForward = wc.navigationHistory.canGoForward()
  push(entry)
}

function focusAccountFromNotification(accountId: string): void {
  const main = getMainWindow()
  if (main) {
    if (main.isMinimized()) main.restore()
    main.focus()
    main.webContents.send(IPC.appShortcut, { type: 'focus-account', accountId })
  }
  viewManager.activate(accountId)
}

function ensure(accountId: string): Entry | undefined {
  const existing = entries.get(accountId)
  if (existing) return existing
  const account = accountService.get(accountId)
  const main = getMainWindow()
  if (!account || !main) return undefined

  if (autoSleptIds.delete(accountId)) pushAutoSlept()

  const view = new WebContentsView({
    webPreferences: {
      session: getAccountSession(accountId),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  })
  view.setBackgroundColor(THEME_CHROME[db.getSettings().theme].surface)
  view.setBorderRadius(16)
  view.setVisible(false)
  main.contentView.addChildView(view)

  const now = Date.now()
  const entry: Entry = {
    view,
    host: main,
    createdAt: now,
    lastStopLoadingAt: now,
    lastAlertAt: 0,
    lastTitle: '',
    state: {
      accountId,
      url: '',
      title: '',
      loading: true,
      canGoBack: false,
      canGoForward: false,
      detached: false,
      downloading: 0,
      unreadEvents: 0,
      lastActiveAt: now
    }
  }
  entries.set(accountId, entry)

  const wc = view.webContents
  applyNavigationGuard(wc)
  bindShortcuts(wc, () => accountId)
  wc.on('did-start-loading', () => {
    entry.state.loading = true
    push(entry)
  })
  const triggerActivityAlert = (
    kind: ActivityNotification['kind'],
    title: string,
    detail: string
  ): void => {
    const acc = accountService.get(accountId)
    const settings = db.getSettings()
    if (!settings.enableActivityAlerts || acc?.watchActivity === false) return
    if (isAccountVisibleToUser(accountId, entry)) return
    // 同账号 10 秒防抖，避免短时间连发多条重复红点
    const nowTs = Date.now()
    if (nowTs - entry.lastAlertAt < 10_000) return
    entry.lastAlertAt = nowTs

    entry.state.unreadEvents += 1
    push(entry)
    const item: ActivityNotification = {
      id: randomUUID(),
      accountId,
      accountName: acc?.name ?? '未知账号',
      accountColor: acc?.color ?? '#4f46e5',
      title,
      detail,
      createdAt: nowTs,
      read: false,
      kind
    }
    const list = db.pushNotification(item)
    broadcast(IPC.notificationsUpdated, list)
    notifyActivity(item, () => focusAccountFromNotification(accountId))
  }

  wc.on('did-stop-loading', () => {
    entry.state.loading = false
    entry.lastStopLoadingAt = Date.now()
    entry.lastTitle = wc.getTitle()
    // 页面加载或跨域跳转后保持对应视图的缩放比例
    const main = getMainWindow()
    const targetZoom = entry.host === main && gridSlots !== null ? gridZoomFactor : 1.0
    applyZoomIfNeeded(entry, targetZoom)
    updateNav(entry)
    // 仅在 muse.ai 域名下挂载只读状态与新消息观察器
    const curUrl = wc.getURL()
    if (isInAppUrl(curUrl) && new URL(curUrl).hostname.endsWith('muse.ai')) {
      void wc.executeJavaScript(MUSE_ACTIVITY_WATCHER_SCRIPT).catch(() => {})
    }
  })

  // 接收只读观察脚本上报的真实 Muse 状态跃迁 / 新回复 / 网页原生通知
  wc.on('console-message', (ev) => {
    const msg = ev.message
    if (!msg.startsWith(ACTIVITY_PREFIX)) return
    try {
      const payload = JSON.parse(msg.slice(ACTIVITY_PREFIX.length)) as MuseActivityPayload
      const kind: ActivityNotification['kind'] =
        payload.kind === 'task-done' ? 'task-done' : 'page-change'
      triggerActivityAlert(kind, payload.title, payload.detail)
    } catch {
      // 忽略格式异常的日志
    }
  })

  wc.on('page-title-updated', (_e, nextTitle) => {
    const prev = entry.lastTitle
    entry.lastTitle = nextTitle
    updateNav(entry)

    // 标题通道严格去噪：必须加载完成后稳定满 10 秒，且标题变化符合真实未读/完成特征
    if (
      !entry.state.loading &&
      Date.now() - entry.lastStopLoadingAt > 10_000 &&
      isMeaningfulTitleChange(prev, nextTitle)
    ) {
      triggerActivityAlert('page-change', '后台页面有新动静', `标题更新为「${nextTitle}」`)
    }
  })

  const onNavigated = (): void => {
    entry.state.lastActiveAt = Date.now()
    updateNav(entry)
    const url = wc.getURL()
    if (isInAppUrl(url) && new URL(url).hostname.endsWith('muse.ai')) {
      accountService.setLastUrl(accountId, url)
    }
  }
  wc.on('did-navigate', onNavigated)
  wc.on('did-navigate-in-page', onNavigated)
  wc.on('render-process-gone', () => {
    entry.state.loading = false
    entry.state.title = '页面已崩溃，请刷新'
    push(entry)
  })

  const start = account.lastUrl && isInAppUrl(account.lastUrl) ? account.lastUrl : MUSE_URL
  void wc.loadURL(start)
  push(entry)
  persistOpenState()
  return entry
}

export const viewManager = {
  getActiveId: (): string | undefined => activeId,

  getStates: (): ViewState[] => [...entries.values()].map((e) => e.state),

  getAutoSleptIds: (): string[] => [...autoSleptIds],

  hasView: (accountId: string): boolean => entries.has(accountId),

  /** 后台预加载某个账号视图（不切换当前激活账号） */
  preload(accountId: string): void {
    ensure(accountId)
  },

  /** 在分屏监控墙中唤醒某个账号并立即刷新分屏布局 */
  wake(accountId: string): void {
    const entry = ensure(accountId)
    if (!entry) return
    entry.state.lastActiveAt = Date.now()
    const main = getMainWindow()
    if (main) layout(main)
    push(entry)
  },

  /** 主窗口中切换到某个账号；同时重置闲置计时并清除未读动静角标 */
  activate(accountId: string): void {
    const entry = ensure(accountId)
    if (!entry) return
    activeId = accountId
    entry.state.lastActiveAt = Date.now()
    if (entry.state.unreadEvents > 0) {
      entry.state.unreadEvents = 0
      const list = db.markAccountNotificationsRead(accountId)
      broadcast(IPC.notificationsUpdated, list)
      push(entry)
    }
    const main = getMainWindow()
    if (main) layout(main)
    if (entry.state.detached) getDetachedWindow(accountId)?.focus()
    broadcast(IPC.viewActiveChanged, activeId)
    persistOpenState()
  },

  clearUnread(accountId: string): void {
    const entry = entries.get(accountId)
    if (entry && entry.state.unreadEvents > 0) {
      entry.state.unreadEvents = 0
      push(entry)
    }
    const list = db.markAccountNotificationsRead(accountId)
    broadcast(IPC.notificationsUpdated, list)
  },

  /** 壳窗口上报单页内容区位置 */
  setBounds(host: BrowserWindow, bounds: Bounds): void {
    hostBounds.set(host, bounds)
    if (host === getMainWindow()) mainBounds = bounds
    layout(host)
  },

  /** 主窗口上报分屏监控墙中各在线账号槽位的裁剪坐标与原生缩放比例（传 null 退出分屏并恢复 100% 缩放） */
  setGridSlots(slots: Record<string, Bounds> | null, zoomFactor = 1.0): void {
    gridSlots = slots
    gridZoomFactor = slots ? zoomFactor : 1.0
    const main = getMainWindow()
    if (main) layout(main)
  },

  setHostVisible(host: BrowserWindow, visible: boolean): void {
    hostHidden.set(host, !visible)
    layout(host)
  },

  navigate(accountId: string, action: NavAction): void {
    const entry = entries.get(accountId)
    const wc = entry?.view.webContents
    if (!entry || !wc || wc.isDestroyed()) return
    entry.state.lastActiveAt = Date.now()
    const h = wc.navigationHistory
    if (action === 'back' && h.canGoBack()) h.goBack()
    else if (action === 'forward' && h.canGoForward()) h.goForward()
    else if (action === 'reload') wc.reload()
    else if (action === 'stop') wc.stop()
    else if (action === 'home') void wc.loadURL(MUSE_URL)
  },

  /** 将账号视图弹出为独立窗口（页面不重新加载） */
  detach(accountId: string): void {
    const entry = ensure(accountId)
    if (!entry) return
    if (entry.state.detached) {
      getDetachedWindow(accountId)?.focus()
      return
    }
    const account = accountService.get(accountId)
    const win = createDetachedWindow(accountId, account?.name ?? 'Muse', () =>
      viewManager.attach(accountId, true)
    )
    entry.host.contentView.removeChildView(entry.view)
    win.contentView.addChildView(entry.view)
    entry.host = win
    entry.state.detached = true
    entry.state.lastActiveAt = Date.now()
    bindShortcuts(win.webContents, () => accountId)
    layout(win)
    const main = getMainWindow()
    if (main) layout(main)
    push(entry)
  },

  /** 将独立窗口中的视图收回主窗口 */
  attach(accountId: string, fromWindowClose = false): void {
    const entry = entries.get(accountId)
    const main = getMainWindow()
    if (!entry || !entry.state.detached || !main) return
    const win = entry.host
    entry.state.detached = false
    if (!win.isDestroyed()) win.contentView.removeChildView(entry.view)
    main.contentView.addChildView(entry.view)
    entry.host = main
    layout(main)
    push(entry)
    if (!fromWindowClose && !win.isDestroyed()) win.close()
  },

  /** 卸载账号视图以释放内存（登录态保留在磁盘）；autoSlept 标明是否由自动休眠触发 */
  unload(accountId: string, autoSlept = false): void {
    const entry = entries.get(accountId)
    if (!entry) return
    if (entry.state.detached) {
      const win = entry.host
      entry.state.detached = false
      if (!win.isDestroyed()) {
        win.contentView.removeChildView(entry.view)
        win.destroy()
      }
    } else if (!entry.host.isDestroyed()) {
      entry.host.contentView.removeChildView(entry.view)
    }
    entry.view.webContents.close()
    entries.delete(accountId)
    if (autoSlept) {
      autoSleptIds.add(accountId)
      pushAutoSlept()
    } else if (autoSleptIds.delete(accountId)) {
      pushAutoSlept()
    }
    if (activeId === accountId) activeId = undefined
    broadcast(IPC.viewRemoved, accountId)
    broadcast(IPC.viewActiveChanged, activeId)
    persistOpenState()
  },

  /** 仅唤醒指定分组的账号，并自动休眠其余分组的在线账号以释放内存 */
  focusGroupOnly(groupId: string): { woke: number; slept: number } {
    const accounts = accountService.list()
    const skipBusy = db.getSettings().skipSleepWhenBusy
    let woke = 0
    let slept = 0
    for (const acc of accounts) {
      if (acc.groupId === groupId) {
        if (!entries.has(acc.id)) {
          ensure(acc.id)
          woke++
        }
      } else {
        const e = entries.get(acc.id)
        if (!e || e.state.detached) continue
        if (skipBusy && (e.state.downloading > 0 || e.state.loading)) continue
        viewManager.unload(acc.id, true)
        slept++
      }
    }
    const main = getMainWindow()
    if (main) layout(main)
    return { woke, slept }
  },

  /** 唤醒传入的一批账号（如当前监控墙中的全部休眠账号） */
  wakeBatch(accountIds: string[]): number {
    let woke = 0
    for (const id of accountIds) {
      if (!entries.has(id) && accountService.get(id)) {
        ensure(id)
        woke++
      }
    }
    const main = getMainWindow()
    if (main) layout(main)
    return woke
  },

  /** 检查并休眠超过闲置阈值的后台账号（forceNonFocused 为 true 时手动一键休眠非当前聚焦号） */
  sleepIdle(forceNonFocused = false): number {
    const s = db.getSettings()
    const thresholdMs = s.autoSleepMinutes * 60_000
    if (!forceNonFocused && thresholdMs <= 0) return 0

    const now = Date.now()
    const toSleep: string[] = []
    for (const [id, e] of entries) {
      if (e.state.detached) continue
      // 单页专注模式保护正在看的账号；分屏模式保护当前露在可视区里的账号
      if (gridSlots === null && id === activeId) continue
      if (gridSlots !== null && !forceNonFocused && gridSlots[id]) continue
      if (s.skipSleepWhenBusy && (e.state.downloading > 0 || e.state.loading)) continue
      if (forceNonFocused || now - e.state.lastActiveAt >= thresholdMs) {
        toSleep.push(id)
      }
    }
    for (const id of toSleep) viewManager.unload(id, true)
    return toSleep.length
  },

  /** 启动 60 秒间隔的闲置自动休眠后台巡检 */
  startAutoSleepLoop(): void {
    if (sleepTimer) return
    sleepTimer = setInterval(() => {
      viewManager.sleepIdle(false)
    }, 60_000)
    sleepTimer.unref()
  },

  /** 获取某个壳窗口当前承载的账号 */
  accountOfHost(host: BrowserWindow): string | undefined {
    if (host === getMainWindow()) return activeId
    for (const [id, e] of entries) if (e.host === host) return id
    return undefined
  },

  downloadDelta(accountId: string, delta: number): void {
    const entry = entries.get(accountId)
    if (!entry) return
    entry.state.downloading = Math.max(0, entry.state.downloading + delta)
    entry.state.lastActiveAt = Date.now()
    push(entry)
  },

  openDevTools(accountId: string): void {
    entries.get(accountId)?.view.webContents.openDevTools({ mode: 'detach' })
  },

  applyTheme(theme: ThemeMode): void {
    const surface = THEME_CHROME[theme].surface
    for (const e of entries.values()) e.view.setBackgroundColor(surface)
  }
}
