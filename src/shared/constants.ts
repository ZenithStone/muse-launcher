import type { StickyColor, ThemeMode } from './types'

export const APP_NAME = 'Muse 多账号启动器'

/** 目标站点首页 */
export const MUSE_URL = 'https://muse.ai/'

/** 默认分组 ID（兼容老用户无分组数据） */
export const DEFAULT_GROUP_ID = 'grp-default'

/** 允许在应用内弹窗打开的域名（含 Meta/Google/Apple 等第三方登录与支付），其余弹窗外链交给系统浏览器 */
export const IN_APP_HOSTS = [
  'muse.ai',
  'meta.com',
  'facebook.com',
  'instagram.com',
  'fbsbx.com',
  'google.com',
  'gstatic.com',
  'apple.com',
  'github.com',
  'microsoftonline.com',
  'live.com',
  'microsoft.com',
  'stripe.com',
  'cloudflare.com',
  'hcaptcha.com',
  'recaptcha.net'
]

/** 判断 URL 是否允许在应用内打开（含子域名） */
export function isInAppUrl(raw: string): boolean {
  try {
    const { protocol, hostname } = new URL(raw)
    if (protocol !== 'https:' && protocol !== 'http:') return false
    return IN_APP_HOSTS.some((h) => hostname === h || hostname.endsWith('.' + h))
  } catch {
    return false
  }
}

/** 账号标签可选颜色 */
export const ACCOUNT_COLORS = [
  '#4f46e5',
  '#3b82f6',
  '#0ea5e9',
  '#10b981',
  '#84cc16',
  '#f59e0b',
  '#f97316',
  '#ef4444',
  '#ec4899',
  '#64748b'
]

/** 彩色便利贴浅/暗自适应配色表 */
export const STICKY_STYLES: Record<
  StickyColor,
  {
    label: string
    dot: string
    lightBg: string
    lightBorder: string
    lightText: string
    darkBg: string
    darkBorder: string
    darkText: string
  }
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

/** 计算距离到期日的剩余天数（负数表示已过期） */
export function daysUntilExpiry(expiresAt?: string): number | null {
  if (!expiresAt) return null
  const now = new Date()
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())
  const targetUtc = Date.parse(`${expiresAt}T00:00:00Z`)
  if (Number.isNaN(targetUtc)) return null
  return Math.round((targetUtc - todayUtc) / 86_400_000)
}

/** 顶部导航标题栏高度，需与 Windows titleBarOverlay 保持一致 */
export const TITLEBAR_HEIGHT = 48

/** 外观主题对应的原生窗口底色与标题栏图标色（Magic UI / Apple 展示风） */
export const THEME_CHROME: Record<
  ThemeMode,
  { backdrop: string; surface: string; symbol: string }
> = {
  light: { backdrop: '#f5f5f7', surface: '#ffffff', symbol: '#1d1d1f' },
  dark: { backdrop: '#09090b', surface: '#131316', symbol: '#a1a1aa' }
}

/** 兼容引用：默认浅色托盘底色 */
export const APP_BG = THEME_CHROME.light.backdrop
