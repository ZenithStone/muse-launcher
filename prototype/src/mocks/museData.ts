import type {
  AccountGroup,
  AccountProfile,
  ActivityNotification,
  DownloadRecord,
  ExportBundle,
  LauncherSettings,
  StickyColor
} from '../types/muse'

export const PRESET_COLORS = [
  '#4f46e5',
  '#3b82f6',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#ec4899',
  '#64748b'
]

/** 彩色便利贴浅/暗自适应配色样式表 */
export const STICKY_STYLES: Record<
  StickyColor,
  { label: string; dot: string; lightBg: string; lightBorder: string; lightText: string; darkBg: string; darkBorder: string; darkText: string }
> = {
  amber: {
    label: '暖黄便利贴',
    dot: '#f59e0b',
    lightBg: '#fffbeb',
    lightBorder: '#fde68a',
    lightText: '#92400e',
    darkBg: 'rgba(245, 158, 11, 0.14)',
    darkBorder: 'rgba(245, 158, 11, 0.3)',
    darkText: '#fcd34d'
  },
  sky: {
    label: '晴蓝便利贴',
    dot: '#0ea5e9',
    lightBg: '#f0f9ff',
    lightBorder: '#bae6fd',
    lightText: '#075985',
    darkBg: 'rgba(14, 165, 233, 0.14)',
    darkBorder: 'rgba(14, 165, 233, 0.3)',
    darkText: '#7dd3fc'
  },
  emerald: {
    label: '青绿便利贴',
    dot: '#10b981',
    lightBg: '#ecfdf5',
    lightBorder: '#a7f3d0',
    lightText: '#065f46',
    darkBg: 'rgba(16, 185, 129, 0.14)',
    darkBorder: 'rgba(16, 185, 129, 0.3)',
    darkText: '#6ee7b7'
  },
  rose: {
    label: '粉红便利贴',
    dot: '#f43f5e',
    lightBg: '#fff1f2',
    lightBorder: '#fecdd3',
    lightText: '#9f1239',
    darkBg: 'rgba(244, 63, 94, 0.14)',
    darkBorder: 'rgba(244, 63, 94, 0.3)',
    darkText: '#fda4af'
  },
  violet: {
    label: '淡紫便利贴',
    dot: '#8b5cf6',
    lightBg: '#f5f3ff',
    lightBorder: '#ddd6fe',
    lightText: '#5b21b6',
    darkBg: 'rgba(139, 92, 246, 0.14)',
    darkBorder: 'rgba(139, 92, 246, 0.3)',
    darkText: '#c4b5fd'
  },
  none: {
    label: '无便签',
    dot: '#94a3b8',
    lightBg: 'transparent',
    lightBorder: 'transparent',
    lightText: '#6e6e73',
    darkBg: 'transparent',
    darkBorder: 'transparent',
    darkText: '#a1a1aa'
  }
}

/** 固定以原型基准日 2026-12-10 计算到期剩余天数 */
export const DEMO_TODAY = '2026-12-10'

export function daysUntilExpiry(expiresAt?: string): number | null {
  if (!expiresAt) return null
  const t0 = new Date(`${DEMO_TODAY}T00:00:00Z`).getTime()
  const t1 = new Date(`${expiresAt}T00:00:00Z`).getTime()
  if (Number.isNaN(t1)) return null
  return Math.round((t1 - t0) / 86_400_000)
}

export const INITIAL_GROUPS: AccountGroup[] = [
  { id: 'grp-core', name: '核心主号组', color: '#4f46e5', description: '品牌官网与核心发布资产' },
  { id: 'grp-matrix', name: '社媒增长矩阵', color: '#10b981', description: '海内外多渠道投放与教程号' },
  { id: 'grp-client', name: '客户交付与备份', color: '#f59e0b', description: '外发审片专号与历史归档' }
]

export const INITIAL_SETTINGS: LauncherSettings = {
  downloadRoot: 'C:\\Users\\YourName\\Downloads\\MuseLauncher',
  restoreOnStartup: true,
  notifyOnDownload: true,
  autoSleepMinutes: 30,
  skipSleepWhenBusy: true,
  enableActivityAlerts: true,
  expiryWarnDays: 7
}

export const INITIAL_ACCOUNTS: AccountProfile[] = [
  {
    id: 'acc-01',
    groupId: 'grp-core',
    partitionId: 'persist:muse-8f3a1c',
    name: '01 · 品牌主站 Studio',
    email: 'studio@zenithmedia.cn',
    plan: 'Team',
    color: '#4f46e5',
    stickyColor: 'violet',
    stickyNote: '周五发布会母版都在 keynote 文件夹，切勿删草稿',
    expiresAt: '2027-04-18',
    quotaLabel: '存储 62% · 1.24TB/2TB',
    watchActivity: true,
    unreadEvents: 0,
    liveStatusText: '正在导出 4K 主视觉成片 (82%)',
    idleMinutes: 2,
    status: 'online',
    memoryMB: 218,
    currentPath: 'collections/product-keynote-2026',
    history: ['', 'collections/product-keynote-2026'],
    historyIndex: 1,
    videos: [
      {
        id: 'v-101',
        title: '2026 冬季新品发布会主视觉成片_Master.mp4',
        folder: 'collections/product-keynote-2026',
        duration: '04:38',
        resolution: '4K 60fps',
        size: '1.42 GB',
        views: 12840,
        aiIndexed: true,
        updatedAt: '12 分钟前'
      },
      {
        id: 'v-102',
        title: '桌面端多窗口引擎架构演示录屏.mp4',
        folder: 'collections/product-keynote-2026',
        duration: '02:15',
        resolution: '4K 30fps',
        size: '618 MB',
        views: 4390,
        aiIndexed: true,
        updatedAt: '2 小时前'
      }
    ]
  },
  {
    id: 'acc-02',
    groupId: 'grp-core',
    partitionId: 'persist:muse-6a21bd',
    name: '02 · 官网文档视频库',
    email: 'docs@zenithmedia.cn',
    plan: 'Pro',
    color: '#3b82f6',
    stickyColor: 'sky',
    stickyNote: '嵌入帮助中心的无水印播放器，改链接会致 404',
    expiresAt: '2026-12-14',
    quotaLabel: '余 4 天续费 · 380GB/500GB',
    watchActivity: true,
    unreadEvents: 0,
    liveStatusText: '全部 42 条嵌入视频播放正常',
    idleMinutes: 19,
    status: 'online',
    memoryMB: 174,
    currentPath: 'collections/help-center-embeds',
    history: ['collections/help-center-embeds'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-201',
        title: '01_三分钟快速上手指南_中文配音.mp4',
        folder: 'collections/help-center-embeds',
        duration: '03:06',
        resolution: '1080p 60fps',
        size: '284 MB',
        views: 31200,
        aiIndexed: true,
        updatedAt: '昨天'
      }
    ]
  },
  {
    id: 'acc-03',
    groupId: 'grp-core',
    partitionId: 'persist:muse-1d90ef',
    name: '03 · 研发内测录屏号',
    email: 'qa-lab@zenithmedia.cn',
    plan: 'Pro',
    color: '#0ea5e9',
    stickyColor: 'amber',
    stickyNote: '仅内部测试，每月 1 号清空过期录屏释放空间',
    expiresAt: '2027-01-20',
    quotaLabel: '存储 28%',
    watchActivity: false,
    unreadEvents: 0,
    liveStatusText: '已闲置 24 分钟 · 6 分钟后自动休眠',
    idleMinutes: 24,
    status: 'online',
    memoryMB: 162,
    currentPath: 'collections/sprint-42-bugs',
    history: ['collections/sprint-42-bugs'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-301',
        title: 'Bug复现_多屏DPI切换渲染对比.mp4',
        folder: 'collections/sprint-42-bugs',
        duration: '01:12',
        resolution: '1080p 60fps',
        size: '96 MB',
        views: 18,
        aiIndexed: true,
        updatedAt: '3 小时前'
      }
    ]
  },
  {
    id: 'acc-04',
    groupId: 'grp-matrix',
    partitionId: 'persist:muse-4c19e0',
    name: '04 · 北美增长矩阵 US',
    email: 'growth.us@zenithmedia.io',
    plan: 'Pro',
    color: '#10b981',
    stickyColor: 'emerald',
    stickyNote: 'YouTube & Landing Page 英文素材主号，需开 AI 字幕',
    expiresAt: '2027-06-01',
    quotaLabel: '存储 54% · 英文区',
    watchActivity: true,
    unreadEvents: 1,
    liveStatusText: 'AI 字幕索引刚刚完成（有新动静）',
    idleMinutes: 5,
    status: 'online',
    memoryMB: 192,
    currentPath: 'collections/onboarding-en',
    history: ['collections/onboarding-en'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-401',
        title: 'Quickstart_Guide_EN_Subtitled_v3.mp4',
        folder: 'collections/onboarding-en',
        duration: '03:12',
        resolution: '4K 30fps',
        size: '842 MB',
        views: 26410,
        aiIndexed: true,
        updatedAt: '刚刚完成'
      }
    ]
  },
  {
    id: 'acc-05',
    groupId: 'grp-matrix',
    partitionId: 'persist:muse-7b43a2',
    name: '05 · 欧洲德法分站 EU',
    email: 'eu-campaign@zenithmedia.io',
    plan: 'Pro',
    color: '#14b8a6',
    stickyColor: 'sky',
    stickyNote: '德语/法语配音成片库，绑定公司欧元卡自动续费',
    expiresAt: '2026-12-12',
    quotaLabel: '余 2 天到期 · 需确认扣款',
    watchActivity: true,
    unreadEvents: 0,
    liveStatusText: '4K 德语版转码中 (45%)',
    idleMinutes: 8,
    status: 'online',
    memoryMB: 184,
    currentPath: 'collections/de-fr-launch',
    history: ['collections/de-fr-launch'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-501',
        title: 'Produktvorstellung_DE_4K.mp4',
        folder: 'collections/de-fr-launch',
        duration: '02:44',
        resolution: '4K 30fps',
        size: '710 MB',
        views: 5890,
        aiIndexed: true,
        updatedAt: '28 分钟前'
      }
    ]
  },
  {
    id: 'acc-06',
    groupId: 'grp-matrix',
    partitionId: 'persist:muse-5e88c1',
    name: '06 · 短视频竖屏矩阵',
    email: 'shorts@zenithmedia.cn',
    plan: 'Starter',
    color: '#ec4899',
    stickyColor: 'rose',
    stickyNote: '专门存 9:16 竖屏混剪，导出前记得勾选高码率',
    expiresAt: '2027-02-28',
    quotaLabel: '本月已传 18/30 条',
    watchActivity: true,
    unreadEvents: 0,
    liveStatusText: '已自动休眠 · 释放 176 MB',
    idleMinutes: 42,
    autoSlept: true,
    status: 'sleeping',
    memoryMB: 0,
    currentPath: 'collections/vertical-reels',
    history: ['collections/vertical-reels'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-601',
        title: '功能亮点混剪短片_9x16.mov',
        folder: 'collections/vertical-reels',
        duration: '00:54',
        resolution: '1080p 60fps',
        size: '196 MB',
        views: 8920,
        aiIndexed: true,
        updatedAt: '昨天'
      }
    ]
  },
  {
    id: 'acc-07',
    groupId: 'grp-client',
    partitionId: 'persist:muse-9b72d4',
    name: '07 · 客户审片 · 星河互动',
    email: 'delivery@starlight-interactive.com',
    plan: 'Pro',
    color: '#f59e0b',
    stickyColor: 'amber',
    stickyNote: '仅放星河项目外发样片，审片密码：SH2026',
    expiresAt: '2026-12-30',
    quotaLabel: '项目交付专用',
    watchActivity: true,
    unreadEvents: 1,
    liveStatusText: '收到 2 条客户时间轴批注',
    idleMinutes: 4,
    status: 'detached',
    memoryMB: 172,
    currentPath: 'review/starlight-cg-trailer',
    history: ['review/starlight-cg-trailer'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-701',
        title: '星河纪元 CG 预告片_审片第三版_Timecode.mp4',
        folder: 'review/starlight-cg-trailer',
        duration: '01:48',
        resolution: '4K 60fps',
        size: '964 MB',
        views: 318,
        aiIndexed: true,
        updatedAt: '今天 16:40'
      }
    ]
  },
  {
    id: 'acc-08',
    groupId: 'grp-client',
    partitionId: 'persist:muse-3f11a9',
    name: '08 · 客户审片 · 极光影业',
    email: 'review@aurora-film.cn',
    plan: 'Starter',
    color: '#ef4444',
    stickyColor: 'rose',
    stickyNote: '套餐已到期，续费前先不要往里面传新原片！',
    expiresAt: '2026-12-08',
    quotaLabel: '已过期 2 天 · 待续费',
    watchActivity: false,
    unreadEvents: 0,
    liveStatusText: '会员已过期 · 仅支持只读下载',
    idleMinutes: 27,
    status: 'online',
    memoryMB: 158,
    currentPath: 'review/aurora-tvc-q4',
    history: ['review/aurora-tvc-q4'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-801',
        title: '极光冬季广告片_调色定稿.mp4',
        folder: 'review/aurora-tvc-q4',
        duration: '00:45',
        resolution: '4K 60fps',
        size: '512 MB',
        views: 94,
        aiIndexed: true,
        updatedAt: '5 天前'
      }
    ]
  },
  {
    id: 'acc-09',
    groupId: 'grp-client',
    partitionId: 'persist:muse-2d60fa',
    name: '09 · 2025 历史归档库',
    email: 'archive-2025@zenithmedia.cn',
    plan: 'Starter',
    color: '#64748b',
    stickyColor: 'none',
    stickyNote: '冷备份库，平时保持休眠不占内存',
    expiresAt: '2027-09-01',
    quotaLabel: '已存 88% · 冷备份',
    watchActivity: false,
    unreadEvents: 0,
    liveStatusText: '已自动休眠 · Cookie 永久保留',
    idleMinutes: 95,
    autoSlept: true,
    status: 'sleeping',
    memoryMB: 0,
    currentPath: 'archive/2025-q4',
    history: ['archive/2025-q4'],
    historyIndex: 0,
    videos: [
      {
        id: 'v-901',
        title: '2025 年度品牌宣传混剪归档母版.mp4',
        folder: 'archive/2025-q4',
        duration: '03:55',
        resolution: '4K 30fps',
        size: '1.05 GB',
        views: 19200,
        aiIndexed: true,
        updatedAt: '2025-12-28'
      }
    ]
  }
]

export const INITIAL_NOTIFICATIONS: ActivityNotification[] = [
  {
    id: 'ntf-1',
    accountId: 'acc-04',
    accountName: '04 · 北美增长矩阵 US',
    accountColor: '#10b981',
    title: '网页标题变化：AI 字幕索引已完成',
    detail: 'Quickstart_Guide_EN_Subtitled_v3.mp4 已完成转写，可直接复制嵌入代码',
    time: '3 分钟前',
    read: false,
    kind: 'task-done'
  },
  {
    id: 'ntf-2',
    accountId: 'acc-07',
    accountName: '07 · 客户审片 · 星河互动',
    accountColor: '#f59e0b',
    title: '页面有新动静：收到 2 条审片批注',
    detail: '标题变为「(2) 星河纪元 CG 预告片 - muse.ai」',
    time: '14 分钟前',
    read: false,
    kind: 'page-change'
  },
  {
    id: 'ntf-3',
    accountId: 'acc-05',
    accountName: '05 · 欧洲德法分站 EU',
    accountColor: '#14b8a6',
    title: '会员到期提醒：仅剩 2 天',
    detail: '到期日 2026-12-12，请确认欧元卡自动扣款状态',
    time: '今天 09:00',
    read: true,
    kind: 'expiry'
  }
]

export const INITIAL_DOWNLOADS: DownloadRecord[] = [
  {
    id: 'dl-1',
    accountId: 'acc-01',
    accountName: '01 · 品牌主站 Studio',
    accountColor: '#4f46e5',
    filename: '2026 冬季新品发布会主视觉成片_Master.mp4',
    targetDir: 'Downloads\\MuseLauncher\\01 · 品牌主站 Studio\\2026-12-10',
    size: '1.42 GB',
    progress: 82,
    status: 'downloading',
    time: '进行中 · 剩余 11 秒'
  },
  {
    id: 'dl-2',
    accountId: 'acc-04',
    accountName: '04 · 北美增长矩阵 US',
    accountColor: '#10b981',
    filename: 'Quickstart_Guide_EN_Subtitled_v3.mp4',
    targetDir: 'Downloads\\MuseLauncher\\04 · 北美增长矩阵 US\\2026-12-10',
    size: '842 MB',
    progress: 100,
    status: 'completed',
    time: '今天 01:12 已归档'
  }
]

/** 供原型一键演练“导入搬家包”的示例配置文件 */
export const SAMPLE_IMPORT_BUNDLE: ExportBundle = {
  schemaVersion: '2.0',
  exportedAt: '2026-12-10T02:30:00+08:00',
  containsCredentials: false,
  groups: [
    { id: 'grp-jp', name: '日韩出海新组', color: '#8b5cf6', description: '从公司电脑导出的日韩投放组' }
  ],
  accounts: [
    {
      name: '10 · 日本东京站 JP',
      groupId: 'grp-jp',
      email: 'jp-studio@zenithmedia.io',
      plan: 'Pro',
      color: '#8b5cf6',
      stickyColor: 'violet',
      stickyNote: '日文配音样片专用，新电脑导入后扫码登录一次即可',
      expiresAt: '2027-05-15',
      quotaLabel: '存储 12%',
      watchActivity: true
    },
    {
      name: '02 · 官网文档视频库',
      groupId: 'grp-core',
      email: 'docs@zenithmedia.cn',
      plan: 'Pro',
      color: '#3b82f6',
      stickyColor: 'emerald',
      stickyNote: '【已从搬家包同步】已续费至 2027 年底，无需重复付款',
      expiresAt: '2027-12-14',
      quotaLabel: '已续费 · 380GB/500GB',
      watchActivity: true
    }
  ],
  settings: {
    autoSleepMinutes: 30,
    skipSleepWhenBusy: true,
    enableActivityAlerts: true,
    expiryWarnDays: 7
  }
}
