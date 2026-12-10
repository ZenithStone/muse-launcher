import { CheckCircle2, FolderOpen, Loader2, Trash2, X, XCircle } from 'lucide-react'
import { useModalViewGuard } from '@/hooks/useModalViewGuard'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'

interface Props {
  open: boolean
  onClose: () => void
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  let v = bytes
  let i = 0
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024
    i++
  }
  return `${v.toFixed(i === 0 ? 0 : 1)} ${units[i]}`
}

function formatTime(ts: number): string {
  const d = new Date(ts)
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`
}

/** 右侧悬浮圆角下载自动分流归档抽屉 */
export function DownloadsDrawer({ open, onClose }: Props) {
  useModalViewGuard(open)
  const { downloads, settings } = useAccounts()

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
          <div className="min-w-0">
            <div className="text-sm font-semibold tracking-tight">下载智能分流中心</div>
            <div
              className="mt-0.5 truncate font-mono text-[11px] text-[var(--a-muted)]"
              title={settings?.downloadRoot}
            >
              {settings?.downloadRoot}\账号名\日期\
            </div>
          </div>
          <div className="flex items-center gap-1">
            {downloads.some((d) => d.state !== 'progressing') && (
              <button
                type="button"
                title="清空已完成记录"
                onClick={() => void api.downloads.clearFinished()}
                className="rounded-full p-1.5 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <Trash2 className="size-3.5" strokeWidth={1.75} />
              </button>
            )}
            <button
              type="button"
              title="打开下载根目录"
              onClick={() => api.settings.openDownloadDir()}
              className="rounded-full p-1.5 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <FolderOpen className="size-3.5" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <X className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {downloads.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-xs text-[var(--a-muted)]">
              <FolderOpen className="size-7 text-[var(--a-subtle)]" strokeWidth={1.5} />
              <div>暂无下载归档记录</div>
              <div className="text-[11px] text-[var(--a-subtle)]">
                在任意 Muse 账号页面中下载文件时，将自动按账号名与日期归档
              </div>
            </div>
          ) : (
            downloads.map((r) => {
              const pct =
                r.totalBytes > 0 ? Math.min(100, Math.round((r.receivedBytes / r.totalBytes) * 100)) : 0
              return (
                <div
                  key={r.id}
                  onClick={() => r.state === 'completed' && api.settings.showItemInFolder(r.savePath)}
                  className={`rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5 transition-colors ${
                    r.state === 'completed' ? 'cursor-pointer hover:border-[var(--a-border-strong)]' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-medium">
                      <span
                        className="size-2 shrink-0 rounded-full"
                        style={{ background: r.accountColor }}
                      />
                      <span className="truncate">{r.accountName}</span>
                    </span>
                    <span className="tabular-nums shrink-0 font-mono text-[11px] text-[var(--a-muted)]">
                      {formatBytes(r.totalBytes || r.receivedBytes)}
                    </span>
                  </div>

                  <div className="mt-1.5 truncate text-xs font-semibold">{r.filename}</div>
                  <div
                    className="mt-1 truncate font-mono text-[11px] text-[var(--a-subtle)]"
                    title={r.savePath}
                  >
                    {r.savePath}
                  </div>

                  {r.state === 'progressing' ? (
                    <div className="mt-2.5 space-y-1.5">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--a-border)]">
                        <div
                          className="h-full rounded-full bg-[var(--a-accent)] transition-all"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-[var(--a-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <Loader2 className="size-3 animate-spin" /> 下载中…
                        </span>
                        <span className="tabular-nums font-mono">{pct}%</span>
                      </div>
                    </div>
                  ) : r.state === 'completed' ? (
                    <div className="mt-2 flex items-center justify-between text-[11px] text-emerald-600 dark:text-emerald-400">
                      <span className="inline-flex items-center gap-1 font-medium">
                        <CheckCircle2 className="size-3.5" strokeWidth={1.75} />
                        已归档 · 点击定位文件
                      </span>
                      <span className="tabular-nums text-[var(--a-subtle)]">
                        {formatTime(r.createdAt)}
                      </span>
                    </div>
                  ) : (
                    <div className="mt-2 flex items-center gap-1 text-[11px] text-amber-600 dark:text-amber-400">
                      <XCircle className="size-3.5" strokeWidth={1.75} />
                      {r.state === 'cancelled' ? '已取消' : '下载中断'}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
