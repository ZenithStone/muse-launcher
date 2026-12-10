import { app, BrowserWindow, Menu } from 'electron'
import { join } from 'node:path'
import { IPC } from '@shared/ipc-channels'
import { accountService } from './account-service'
import { registerIpc } from './ipc'
import { notifyDownload } from './notifications'
import { CHROME_UA, initSessionManager } from './session-manager'
import { bindShortcuts } from './shortcuts'
import { db } from './store'
import { viewManager } from './view-manager'
import { broadcast, createMainWindow, getMainWindow } from './window-manager'

// 固定数据目录为 MuseLauncher（Windows: %APPDATA%\MuseLauncher；macOS: ~/Library/Application Support/MuseLauncher）
app.setPath('userData', join(app.getPath('appData'), 'MuseLauncher'))
if (process.platform === 'win32') app.setAppUserModelId('com.zenith.muselauncher')
app.userAgentFallback = CHROME_UA

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', () => {
    const main = getMainWindow()
    if (main) {
      if (main.isMinimized()) main.restore()
      main.focus()
    }
  })

  // Windows 移除默认菜单避免 Ctrl+R 刷新壳界面；macOS 必须保留最小 App + Edit 菜单，否则 Cmd+C/V/A 会失效
  if (process.platform === 'darwin') {
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { role: 'appMenu' },
        { role: 'editMenu' },
        { role: 'windowMenu' }
      ])
    )
  } else {
    Menu.setApplicationMenu(null)
  }

  app.whenReady().then(() => {
    initSessionManager({
      onDownloadStart: (id) => viewManager.downloadDelta(id, 1),
      onDownloadRecord: (record) => {
        const list = db.upsertDownload(record)
        broadcast(IPC.downloadsUpdated, list)
      },
      onDownloadDone: (e, record) => {
        viewManager.downloadDelta(e.accountId, -1)
        const list = db.upsertDownload(record)
        broadcast(IPC.downloadsUpdated, list)
        broadcast(IPC.downloadDone, e)
        notifyDownload(e)
      }
    })
    registerIpc()
    viewManager.startAutoSleepLoop()

    const main = createMainWindow()
    bindShortcuts(main.webContents, () => viewManager.getActiveId())

    // 恢复上次打开的账号
    main.webContents.once('did-finish-load', () => {
      const ws = db.getWindowState()
      const valid = new Set(accountService.list().map((a) => a.id))
      if (db.getSettings().restoreOnStartup) {
        for (const id of ws.openAccountIds) {
          if (valid.has(id) && id !== ws.activeId) viewManager.preload(id)
        }
      }
      const first = ws.activeId && valid.has(ws.activeId) ? ws.activeId : accountService.list()[0]?.id
      if (first) viewManager.activate(first)
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createMainWindow()
    })
  })

  app.on('window-all-closed', () => app.quit())
}
