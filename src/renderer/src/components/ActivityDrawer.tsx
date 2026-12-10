import { Bell, CalendarClock, CheckCheck, Trash2, X } from 'lucide-react'
import { useModalViewGuard } from '@/hooks/useModalViewGuard'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'

interface Props {
  open: boolean
  onClose: () => void
  onEnterAccount: (accountId: string) => void
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 右侧悬浮圆角「网页动静与任务完成通知抽屉」 */
export function ActivityDrawer({ open, onClose, onEnterAccount }: Props) {
  useModalViewGuard(open)
  const notifications = useAccounts((s) => s.notifications)

  if (!open) return null

  const isMac = api.platform === 'darwin'

  return (
    <div
      className={`no-drag animate-fade-in fixed inset-0 z-40 flex justify-end bg-black/25 backdrop-blur-[2px] ${
        isMac ? 'p-3' : 'px-3 pt-12 pb-3'
      }`}
      onClick={onClose}
    >
      <div
        className="flex h-full w-96 max-w-full flex-col overflow-hidden rounded-[22px] border border-[var(--a-border-strong)] bg-[var(--a-surface)]"
        style={{ boxShadow: 'var(--a-shadow-float)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--a-border)] px-5 py-4">
          <div>
            <div className="text-sm font-semibold tracking-tight">任务完成与网页动静提醒</div>
            <div className="mt-0.5 text-[11px] text-[var(--a-muted)]">
              后台账号页面标题更新、下载完成与到期预警
            </div>
          </div>
          <div className="flex items-center gap-1">
            {notifications.some((n) => !n.read) && (
              <button
                type="button"
                title="全部标为已读"
                onClick={() => void api.notifications.markAllRead()}
                className="rounded-full p-1.5 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <CheckCheck className="size-4" strokeWidth={1.75} />
              </button>
            )}
            {notifications.length > 0 && (
              <button
                type="button"
                title="清空通知记录"
                onClick={() => void api.notifications.clear()}
                className="rounded-full p-1.5 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <Trash2 className="size-3.5" strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {notifications.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[var(--a-muted)]">
              <Bell className="size-7 text-[var(--a-subtle)]" strokeWidth={1.5} />
              <div>暂无后台动静提醒</div>
              <div className="max-w-56 text-[11px] text-[var(--a-subtle)]">
                当后台某个账号的网页标题变化或任务完成时，会自动在这里记录并弹出系统通知
              </div>
            </div>
          ) : (
            notifications.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => {
                  void api.notifications.markRead(n.id)
                  onClose()
                  onEnterAccount(n.accountId)
                }}
                className="w-full rounded-2xl border p-3.5 text-left transition-colors"
                style={{
                  background: n.read ? 'var(--a-surface-subtle)' : 'var(--a-accent-soft)',
                  borderColor: n.read ? 'var(--a-border)' : 'var(--a-accent)'
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex min-w-0 items-center gap-1.5 font-semibold">
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: n.accountColor }}
                    />
                    <span className="truncate">{n.accountName}</span>
                  </span>
                  <span className="tabular-nums shrink-0 text-[var(--a-subtle)]">
                    {formatTime(n.createdAt)}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold">
                  {n.kind === 'expiry' ? (
                    <CalendarClock className="size-3.5 shrink-0 text-amber-500" />
                  ) : (
                    <Bell className="size-3.5 shrink-0 text-[var(--a-accent)]" />
                  )}
                  {n.title}
                </div>
                <div className="mt-1 text-[11px] leading-relaxed text-[var(--a-muted)]">
                  {n.detail}
                </div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
