import { app, BrowserWindow, screen } from 'electron'
import { join } from 'node:path'
import { APP_NAME, THEME_CHROME, TITLEBAR_HEIGHT } from '@shared/constants'
import { IPC } from '@shared/ipc-channels'
import type { Bounds, ThemeMode, WindowFullscreenState } from '@shared/types'
import { db } from './store'

let mainWindow: BrowserWindow | null = null
const detachedWindows = new Map<string, BrowserWindow>()

/** 保存的窗口位置若已不在任何屏幕内（如拔掉副屏），则丢弃 */
function visibleOrUndefined<T extends Bounds>(b?: T): T | undefined {
  if (!b) return undefined
  const ok = screen.getAllDisplays().some(({ workArea: w }) => {
    return (
      b.x < w.x + w.width - 50 &&
      b.x + b.width > w.x + 50 &&
      b.y >= w.y - 10 &&
      b.y < w.y + w.height - 50
    )
  })
  return ok ? b : undefined
}

function loadShell(win: BrowserWindow, query: Record<string, string> = {}): void {
  const qs = new URLSearchParams(query).toString()
  const devUrl = process.env['ELECTRON_RENDERER_URL']
  if (!app.isPackaged && devUrl) {
    void win.loadURL(qs ? `${devUrl}?${qs}` : devUrl)
  } else {
    void win.loadFile(
      join(__dirname, '../renderer/index.html'),
      Object.keys(query).length > 0 ? { query } : undefined
    )
  }
}

function baseOptions(): Electron.BrowserWindowConstructorOptions {
  const chrome = THEME_CHROME[db.getSettings().theme]
  const isMac = process.platform === 'darwin'
  return {
    show: false,
    backgroundColor: chrome.backdrop,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isMac
      ? { trafficLightPosition: { x: 16, y: 17 } }
      : {
          titleBarOverlay: {
            color: chrome.backdrop,
            symbolColor: chrome.symbol,
            height: TITLEBAR_HEIGHT
          },
          icon: join(__dirname, '../../resources/icon.ico')
        }),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false
    }
  }
}

/** 切换明/暗外观时，同步更新所有原生窗口底色与 Windows 右上角三键颜色 */
export function applyThemeToWindows(theme: ThemeMode): void {
  const chrome = THEME_CHROME[theme]
  for (const w of shellWindows()) {
    w.setBackgroundColor(chrome.backdrop)
    if (process.platform !== 'darwin' && typeof w.setTitleBarOverlay === 'function') {
      w.setTitleBarOverlay({
        color: chrome.backdrop,
        symbolColor: chrome.symbol,
        height: TITLEBAR_HEIGHT
      })
    }
  }
}

const immersiveWindows = new WeakSet<BrowserWindow>()
/** 记录进入沉浸全屏前是否原本处于非原生全屏，以便退出沉浸时同步还原窗口状态 */
const immersiveEnteredNative = new WeakSet<BrowserWindow>()

function pushFullscreenState(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  const state: WindowFullscreenState = {
    immersive: immersiveWindows.has(win),
    native: win.isFullScreen()
  }
  win.webContents.send(IPC.windowFullscreenChanged, state)
}

/** 绑定系统全屏状态变化广播：原生全屏（如 macOS 绿灯）保持完整界面，退出原生全屏时同步退出沉浸模式 */
function bindFullscreenEvents(win: BrowserWindow): void {
  win.on('enter-full-screen', () => pushFullscreenState(win))
  win.on('leave-full-screen', () => {
    immersiveWindows.delete(win)
    immersiveEnteredNative.delete(win)
    pushFullscreenState(win)
  })
}

export function isWindowImmersive(win: BrowserWindow): boolean {
  return !win.isDestroyed() && immersiveWindows.has(win)
}

export function setWindowImmersive(win: BrowserWindow, flag: boolean): void {
  if (win.isDestroyed()) return
  const currentlyImmersive = immersiveWindows.has(win)
  if (flag === currentlyImmersive) return

  if (flag) {
    if (!win.isFullScreen()) {
      immersiveEnteredNative.add(win)
      win.setFullScreen(true)
    } else {
      immersiveEnteredNative.delete(win)
    }
    immersiveWindows.add(win)
  } else {
    immersiveWindows.delete(win)
    if (immersiveEnteredNative.has(win)) {
      immersiveEnteredNative.delete(win)
      if (win.isFullScreen()) win.setFullScreen(false)
    }
  }
  pushFullscreenState(win)
}

export function toggleWindowImmersive(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  setWindowImmersive(win, !immersiveWindows.has(win))
}

export function toggleWindowNativeFullScreen(win: BrowserWindow): void {
  if (win.isDestroyed()) return
  win.setFullScreen(!win.isFullScreen())
}

export function createMainWindow(): BrowserWindow {
  const saved = visibleOrUndefined(db.getWindowState().main)
  const win = new BrowserWindow({
    ...baseOptions(),
    title: APP_NAME,
    width: saved?.width ?? 1360,
    height: saved?.height ?? 860,
    x: saved?.x,
    y: saved?.y,
    minWidth: 960,
    minHeight: 600
  })
  if (saved?.maximized) win.maximize()
  win.once('ready-to-show', () => win.show())
  bindFullscreenEvents(win)

  win.on('close', () => {
    db.patchWindowState({ main: { ...win.getNormalBounds(), maximized: win.isMaximized() } })
  })
  win.on('closed', () => {
    mainWindow = null
    // 主窗口关闭即退出，顺带关闭所有独立窗口
    for (const w of detachedWindows.values()) w.destroy()
    detachedWindows.clear()
    app.quit()
  })

  loadShell(win)
  mainWindow = win
  return win
}

export function getMainWindow(): BrowserWindow | null {
  return mainWindow
}

/** 创建账号独立窗口；onClose 在窗口即将关闭时回调（用于把视图收回主窗口） */
export function createDetachedWindow(
  accountId: string,
  title: string,
  onClose: () => void
): BrowserWindow {
  const existing = detachedWindows.get(accountId)
  if (existing) {
    existing.focus()
    return existing
  }
  const saved = visibleOrUndefined(db.getWindowState().detached[accountId])
  const win = new BrowserWindow({
    ...baseOptions(),
    title,
    width: saved?.width ?? 1200,
    height: saved?.height ?? 800,
    x: saved?.x,
    y: saved?.y,
    minWidth: 640,
    minHeight: 480
  })
  win.once('ready-to-show', () => win.show())
  bindFullscreenEvents(win)
  win.on('close', () => {
    const detached = { ...db.getWindowState().detached, [accountId]: win.getNormalBounds() }
    db.patchWindowState({ detached })
    onClose()
  })
  win.on('closed', () => detachedWindows.delete(accountId))

  loadShell(win, { mode: 'single', accountId })
  detachedWindows.set(accountId, win)
  return win
}

export function getDetachedWindow(accountId: string): BrowserWindow | undefined {
  return detachedWindows.get(accountId)
}

/** 所有壳窗口（主窗口 + 独立窗口），用于广播 IPC */
export function shellWindows(): BrowserWindow[] {
  const list = [...detachedWindows.values()]
  if (mainWindow) list.unshift(mainWindow)
  return list.filter((w) => !w.isDestroyed())
}

export function broadcast(channel: string, ...args: unknown[]): void {
  for (const w of shellWindows()) w.webContents.send(channel, ...args)
}
