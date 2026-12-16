/** 主进程与渲染进程共用的类型定义（V2 全量） */

export type ThemeMode = 'light' | 'dark'

/** 分屏网格密度 */
export type GridDensity = '1x2' | '2x2' | '3x3'

/** 房间门上的彩色便利贴色板 */
export type StickyColor = 'amber' | 'sky' | 'emerald' | 'rose' | 'violet' | 'none'

export interface AccountGroup {
  id: string
  name: string
  color: string
  description?: string
  order: number
}

export type AccountGroupInput = Pick<AccountGroup, 'name' | 'color' | 'description'>

export interface Account {
  /** 唯一 ID，同时用作 session partition 名的一部分 */
  id: string
  name: string
  /** 所属分组 ID（兼容旧数据，缺省归入默认分组） */
  groupId?: string
  /** 标签颜色（HEX） */
  color: string
  /** 旧版备注（向后兼容） */
  note?: string
  /** 彩色便利贴颜色 */
  stickyColor?: StickyColor
  /** 彩色便利贴正文 */
  stickyNote?: string
  /** 会员到期日期 YYYY-MM-DD（用于临期预警） */
  expiresAt?: string
  /** 手动记录的额度/容量/套餐说明 */
  quotaLabel?: string
  /** 是否监控网页标题变化与任务完成提醒 */
  watchActivity?: boolean
  order: number
  createdAt: number
  /** 上次浏览的页面，重启后恢复 */
  lastUrl?: string
}

export type AccountInput = Pick<
  Account,
  | 'name'
  | 'groupId'
  | 'color'
  | 'note'
  | 'stickyColor'
  | 'stickyNote'
  | 'expiresAt'
  | 'quotaLabel'
  | 'watchActivity'
>

export interface Settings {
  /** 下载根目录，实际保存到 <root>/<账号名>/<YYYY-MM-DD>/ */
  downloadRoot: string
  restoreOnStartup: boolean
  notifyOnDownload: boolean
  /** 外观主题：Apple 银白浅色（默认）或深空暗黑 */
  theme: ThemeMode
  /** 闲置自动休眠阈值（分钟，0 表示关闭） */
  autoSleepMinutes: number
  /** 正在下载或加载时跳过自动休眠 */
  skipSleepWhenBusy: boolean
  /** 开启网页标题变化 / 任务完成提醒 */
  enableActivityAlerts: boolean
  /** 会员到期提前预警天数 */
  expiryWarnDays: number
  /** 记住每个分组（含 'all'）各自偏好的分屏密度 */
  groupGridPrefs: Record<string, GridDensity>
  /** 分屏墙网页缩放比例（0 表示按密度自动推荐：3x3=0.65 / 2x2=0.75 / 1x2=0.90） */
  gridZoom: number
  /** 分屏墙卡片是否启用竖屏长对话高挑比例（适配 Muse 竖屏聊天布局） */
  gridTall: boolean
}

export interface Bounds {
  x: number
  y: number
  width: number
  height: number
}

/** 窗口全屏状态：区分系统原生全屏（如 macOS 绿灯全屏）与沉浸式专注全屏 */
export interface WindowFullscreenState {
  immersive: boolean
  native: boolean
}

export interface WindowState {
  main?: Bounds & { maximized?: boolean }
  detached: Record<string, Bounds>
  /** 上次退出时已加载的账号 */
  openAccountIds: string[]
  activeId?: string
}

/** 单个账号视图的实时状态（主进程推送给渲染进程） */
export interface ViewState {
  accountId: string
  url: string
  title: string
  loading: boolean
  canGoBack: boolean
  canGoForward: boolean
  /** 是否已弹出为独立窗口 */
  detached: boolean
  /** 进行中的下载数量 */
  downloading: number
  /** 后台触发的未读动静数量 */
  unreadEvents: number
  /** 最近一次活跃时间戳（ms），用于前端展示闲置倒计时 */
  lastActiveAt: number
}

export type NavAction = 'back' | 'forward' | 'reload' | 'home' | 'stop'

/** 账号右键菜单可触发的动作 */
export type AccountMenuAction = 'edit' | 'delete'

/** 分组右键菜单可触发的动作 */
export type GroupMenuAction = 'edit' | 'delete' | 'newAccount' | 'openGrid' | 'focusGroupOnly'

export interface DownloadRecord {
  id: string
  accountId: string
  accountName: string
  accountColor: string
  filename: string
  savePath: string
  totalBytes: number
  receivedBytes: number
  state: 'progressing' | 'completed' | 'cancelled' | 'interrupted'
  createdAt: number
}

export interface DownloadEvent {
  accountId: string
  filename: string
  savePath: string
  state: 'completed' | 'cancelled' | 'interrupted'
}

export interface ActivityNotification {
  id: string
  accountId: string
  accountName: string
  accountColor: string
  title: string
  detail: string
  createdAt: number
  read: boolean
  kind: 'task-done' | 'page-change' | 'auto-sleep' | 'expiry'
}

/** 配置一键导入/导出安全搬家包（绝不含 Cookie 或密码） */
export interface ExportBundle {
  schemaVersion: '2.0'
  exportedAt: string
  containsCredentials: false
  groups: Array<Pick<AccountGroup, 'id' | 'name' | 'color' | 'description'>>
  accounts: Array<{
    name: string
    groupId?: string
    color: string
    stickyColor?: StickyColor
    stickyNote?: string
    expiresAt?: string
    quotaLabel?: string
    watchActivity?: boolean
  }>
  settings?: Partial<
    Pick<
      Settings,
      | 'autoSleepMinutes'
      | 'skipSleepWhenBusy'
      | 'enableActivityAlerts'
      | 'expiryWarnDays'
      | 'groupGridPrefs'
    >
  >
}

export interface ImportSummary {
  addedGroups: number
  addedAccounts: number
  updatedAccounts: number
}

/** 渲染进程启动时拉取的初始数据 */
export interface Bootstrap {
  groups: AccountGroup[]
  accounts: Account[]
  settings: Settings
  states: ViewState[]
  downloads: DownloadRecord[]
  notifications: ActivityNotification[]
  /** 因闲置自动休眠的账号 ID 列表 */
  autoSleptIds: string[]
  activeId?: string
}
