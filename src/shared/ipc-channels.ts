/** IPC 通道名常量，主进程与 preload 共用，避免手写字符串出错 */
export const IPC = {
  // 分组
  groupsList: 'groups:list',
  groupsCreate: 'groups:create',
  groupsUpdate: 'groups:update',
  groupsDelete: 'groups:delete',
  groupsReorder: 'groups:reorder',
  groupsChanged: 'groups:changed',
  groupsContextMenu: 'groups:context-menu',
  groupsMenuAction: 'groups:menu-action',

  // 账号
  accountsList: 'accounts:list',
  accountsCreate: 'accounts:create',
  accountsUpdate: 'accounts:update',
  accountsDelete: 'accounts:delete',
  accountsReorder: 'accounts:reorder',
  accountsMove: 'accounts:move',
  accountsChanged: 'accounts:changed',
  accountsContextMenu: 'accounts:context-menu',
  accountsMenuAction: 'accounts:menu-action',

  // 视图与分屏
  viewActivate: 'view:activate',
  viewUnload: 'view:unload',
  viewWake: 'view:wake',
  viewSetBounds: 'view:set-bounds',
  viewSetGridSlots: 'view:set-grid-slots',
  viewSetVisible: 'view:set-visible',
  viewNavigate: 'view:navigate',
  viewDetach: 'view:detach',
  viewAttach: 'view:attach',
  viewFocusGroupOnly: 'view:focus-group-only',
  viewSleepIdleNow: 'view:sleep-idle-now',
  viewWakeAll: 'view:wake-all',
  viewClearUnread: 'view:clear-unread',
  viewStateChanged: 'view:state-changed',
  viewRemoved: 'view:removed',
  viewActiveChanged: 'view:active-changed',
  viewAutoSleptChanged: 'view:auto-slept-changed',
  viewGetStates: 'view:get-states',

  // 设置与配置导入导出
  settingsGet: 'settings:get',
  settingsUpdate: 'settings:update',
  settingsChanged: 'settings:changed',
  settingsPickDownloadRoot: 'settings:pick-download-root',
  configExport: 'config:export',
  configPickImport: 'config:pick-import',
  configApplyImport: 'config:apply-import',
  openPath: 'shell:open-path',
  showItemInFolder: 'shell:show-item-in-folder',

  // 下载
  downloadsList: 'downloads:list',
  downloadsUpdated: 'downloads:updated',
  downloadsClear: 'downloads:clear',
  downloadDone: 'download:done',

  // 动静通知中心
  notificationsUpdated: 'notifications:updated',
  notificationsMarkAllRead: 'notifications:mark-all-read',
  notificationsMarkRead: 'notifications:mark-read',
  notificationsClear: 'notifications:clear',

  // 应用级
  appGetBootstrap: 'app:get-bootstrap',
  appShortcut: 'app:shortcut',
  windowToggleFullscreen: 'window:toggle-fullscreen',
  windowSetFullscreen: 'window:set-fullscreen',
  windowFullscreenChanged: 'window:fullscreen-changed'
} as const

/** 主进程转发给渲染进程的快捷键事件 */
export type ShortcutEvent =
  | { type: 'switch'; index: number }
  | { type: 'new-account' }
  | { type: 'settings' }
  | { type: 'spotlight' }
  | { type: 'focus-account'; accountId: string }
