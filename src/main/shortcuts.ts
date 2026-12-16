import { BrowserWindow, type WebContents } from 'electron'
import { IPC, type ShortcutEvent } from '@shared/ipc-channels'
import { accountService } from './account-service'
import { viewManager } from './view-manager'
import {
  getMainWindow,
  isWindowImmersive,
  setWindowImmersive,
  toggleWindowImmersive,
  toggleWindowNativeFullScreen
} from './window-manager'

const lastEscAt = new WeakMap<BrowserWindow, number>()

function sendToMain(ev: ShortcutEvent): void {
  const main = getMainWindow()
  if (!main) return
  if (main.isMinimized()) main.restore()
  main.focus()
  main.webContents.send(IPC.appShortcut, ev)
}

/**
 * 在 webContents 上拦截快捷键。由于应用菜单被移除（避免默认 Ctrl+R 刷新壳界面），
 * 壳窗口和每个账号视图都需要单独绑定。
 * @param getAccountId 返回快捷键作用的账号（刷新 / 前进后退等）
 */
export function bindShortcuts(wc: WebContents, getAccountId: () => string | undefined): void {
  wc.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    const ctrl = input.control || input.meta
    const key = input.key
    const hostWin =
      BrowserWindow.fromWebContents(wc) ??
      BrowserWindow.getFocusedWindow() ??
      getMainWindow()
    let handled = true

    if (key === 'F11' || (ctrl && input.shift && key.toLowerCase() === 'f')) {
      if (hostWin) toggleWindowImmersive(hostWin)
    } else if (
      process.platform === 'darwin' &&
      input.control &&
      input.meta &&
      key.toLowerCase() === 'f'
    ) {
      if (hostWin) toggleWindowNativeFullScreen(hostWin)
    } else if (key === 'Escape' && hostWin && isWindowImmersive(hostWin)) {
      // 沉浸全屏下连按两次 Esc（450ms 内）退出沉浸全屏，单次 Esc 透传给网页避免误触
      const now = Date.now()
      const prev = lastEscAt.get(hostWin) ?? 0
      if (now - prev <= 450) {
        lastEscAt.delete(hostWin)
        setWindowImmersive(hostWin, false)
      } else {
        lastEscAt.set(hostWin, now)
        handled = false
      }
    } else if (ctrl && !input.shift && !input.alt && /^[1-9]$/.test(key)) {
      const idx = Number(key) - 1
      const acc = accountService.list()[idx]
      if (acc) {
        viewManager.activate(acc.id)
        sendToMain({ type: 'switch', index: idx })
      }
    } else if (ctrl && !input.shift && key.toLowerCase() === 'k') {
      sendToMain({ type: 'spotlight' })
    } else if (ctrl && !input.shift && key.toLowerCase() === 'n') {
      sendToMain({ type: 'new-account' })
    } else if (ctrl && key === ',') {
      sendToMain({ type: 'settings' })
    } else if ((ctrl && key.toLowerCase() === 'r') || key === 'F5') {
      const id = getAccountId()
      if (id) viewManager.navigate(id, 'reload')
    } else if ((input.alt && key === 'ArrowLeft') || (process.platform === 'darwin' && input.meta && key === '[')) {
      const id = getAccountId()
      if (id) viewManager.navigate(id, 'back')
    } else if ((input.alt && key === 'ArrowRight') || (process.platform === 'darwin' && input.meta && key === ']')) {
      const id = getAccountId()
      if (id) viewManager.navigate(id, 'forward')
    } else if (key === 'F12' || (ctrl && input.shift && key.toLowerCase() === 'i')) {
      const id = getAccountId()
      if (id) viewManager.openDevTools(id)
    } else {
      handled = false
    }

    if (handled) event.preventDefault()
  })
}
