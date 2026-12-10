export type AccountStatus = 'online' | 'loading' | 'detached' | 'sleeping'

/** Bento 总览台 / 专注舞台 / 3x3 同屏监控墙 */
export type ViewLayoutMode = 'bento' | 'single' | 'grid'

/** 网格监控密度（支持 1x2 / 2x2 / 3x3） */
export type GridDensity = '1x2' | '2x2' | '3x3'

/** Preset #6 Magic UI / Apple 惊艳展示风：经典银白浅色 vs 深空暗黑 */
export type AppleThemeMode = 'apple-light' | 'apple-dark'

/** 彩色便利贴色板 */
export type StickyColor = 'amber' | 'sky' | 'emerald' | 'rose' | 'violet' | 'none'

export interface AccountGroup {
  id: string
  name: string
  color: string
  description: string
}

export interface MuseVideoItem {
  id: string
  title: string
  folder: string
  duration: string
  resolution: '4K 60fps' | '4K 30fps' | '1080p 60fps'
  size: string
  views: number
  aiIndexed: boolean
  updatedAt: string
}

export interface AccountProfile {
  id: string
  groupId: string
  partitionId: string
  name: string
  email: string
  plan: 'Team' | 'Pro' | 'Starter'
  color: string
  /** 房间门上的彩色便利贴 */
  stickyColor: StickyColor
  stickyNote: string
  /** 套餐到期日期 YYYY-MM-DD（可选） */
  expiresAt?: string
  /** 手动记录的剩余额度/容量标记 */
  quotaLabel?: string
  /** 是否开启后台任务/网页动静监控提醒 */
  watchActivity: boolean
  /** 未读后台动静数 */
  unreadEvents: number
  /** 最近一条网页状态摘要（用于 3x3 宫格展示） */
  liveStatusText: string
  /** 距离上次操作的闲置分钟数 */
  idleMinutes: number
  /** 是否由闲置自动休眠触发 */
  autoSlept?: boolean
  status: AccountStatus
  memoryMB: number
  currentPath: string
  history: string[]
  historyIndex: number
  videos: MuseVideoItem[]
}

export interface ActivityNotification {
  id: string
  accountId: string
  accountName: string
  accountColor: string
  title: string
  detail: string
  time: string
  read: boolean
  kind: 'task-done' | 'page-change' | 'expiry'
}

export interface DownloadRecord {
  id: string
  accountId: string
  accountName: string
  accountColor: string
  filename: string
  targetDir: string
  size: string
  progress: number
  status: 'downloading' | 'completed'
  time: string
}

export interface LauncherSettings {
  downloadRoot: string
  restoreOnStartup: boolean
  notifyOnDownload: boolean
  /** 闲置自动休眠阈值（分钟，0 表示关闭） */
  autoSleepMinutes: number
  /** 有后台任务或下载时跳过自动休眠 */
  skipSleepWhenBusy: boolean
  /** 开启网页标题变化 / 任务完成提醒 */
  enableActivityAlerts: boolean
  /** 到期提前预警天数 */
  expiryWarnDays: number
}

/** 导入导出 JSON 配置文件结构（不含 Cookie / 密码） */
export interface ExportBundle {
  schemaVersion: '2.0'
  exportedAt: string
  containsCredentials: false
  groups: AccountGroup[]
  accounts: Array<{
    name: string
    groupId: string
    email: string
    plan: AccountProfile['plan']
    color: string
    stickyColor: StickyColor
    stickyNote: string
    expiresAt?: string
    quotaLabel?: string
    watchActivity: boolean
  }>
  settings: Pick<
    LauncherSettings,
    'autoSleepMinutes' | 'skipSleepWhenBusy' | 'enableActivityAlerts' | 'expiryWarnDays'
  >
}
