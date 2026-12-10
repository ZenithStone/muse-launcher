import { CalendarClock, StickyNote } from 'lucide-react'
import { daysUntilExpiry, STICKY_STYLES } from '@shared/constants'
import type { Account, ThemeMode } from '@shared/types'

/** 会员到期状态徽章（自动按剩余天数分级变色） */
export function ExpiryBadge({
  expiresAt,
  warnDays,
  compact = false
}: {
  expiresAt?: string
  warnDays: number
  compact?: boolean
}) {
  const days = daysUntilExpiry(expiresAt)
  if (days === null) return null

  const isExpired = days < 0
  const isSoon = days >= 0 && days <= warnDays
  if (compact && !isExpired && !isSoon) return null

  const style = isExpired
    ? {
        background: 'rgba(239, 68, 68, 0.14)',
        color: '#dc2626',
        border: '1px solid rgba(239, 68, 68, 0.28)'
      }
    : isSoon
      ? {
          background: 'rgba(245, 158, 11, 0.14)',
          color: '#d97706',
          border: '1px solid rgba(245, 158, 11, 0.3)'
        }
      : {
          background: 'var(--a-surface-subtle)',
          color: 'var(--a-muted)',
          border: '1px solid var(--a-border)'
        }

  return (
    <span
      className="tabular-nums inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
      style={style}
    >
      <CalendarClock className="size-3" strokeWidth={1.75} />
      {isExpired ? `已过期 ${Math.abs(days)} 天` : isSoon ? `剩 ${days} 天到期` : `到期 ${expiresAt}`}
    </span>
  )
}

/** 贴在每个账号房间门上的彩色便利贴 */
export function StickyNoteCard({
  account,
  theme,
  compact = false
}: {
  account: Account
  theme: ThemeMode
  compact?: boolean
}) {
  const text = (account.stickyNote ?? account.note ?? '').trim()
  const color = account.stickyColor ?? (text ? 'amber' : 'none')
  if (color === 'none' || !text) return null

  const palette = STICKY_STYLES[color]
  const dark = theme === 'dark'

  return (
    <div
      className={`flex items-start gap-2 rounded-xl border ${compact ? 'px-2.5 py-1.5 text-[11px]' : 'px-3 py-2 text-xs'}`}
      style={{
        background: dark ? palette.darkBg : palette.lightBg,
        borderColor: dark ? palette.darkBorder : palette.lightBorder,
        color: dark ? palette.darkText : palette.lightText
      }}
    >
      <StickyNote className="mt-0.5 size-3.5 shrink-0 opacity-80" strokeWidth={1.75} />
      <span className={compact ? 'line-clamp-1 font-medium' : 'leading-relaxed font-medium'}>
        {text}
      </span>
    </div>
  )
}
