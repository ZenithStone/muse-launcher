import { Grid3x3, LayoutDashboard, Plus, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useModalViewGuard } from '@/hooks/useModalViewGuard'
import { useAccounts } from '@/store/accounts'
import { AccountAvatar } from './AccountAvatar'

interface Props {
  open: boolean
  onClose: () => void
  onSelectAccount: (id: string) => void
  onSelectOverview: () => void
  onSelectGrid: () => void
  onNewAccount: () => void
}

/** Apple Spotlight 风格快速检索面板 (Ctrl+K)，支持搜账号名、分组名与彩色便利贴 */
export function SpotlightModal({
  open,
  onClose,
  onSelectAccount,
  onSelectOverview,
  onSelectGrid,
  onNewAccount
}: Props) {
  useModalViewGuard(open)
  const { groups, accounts } = useAccounts()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) return
    setQuery('')
    const onKey = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  const groupMap = Object.fromEntries(groups.map((g) => [g.id, g.name]))
  const q = query.trim().toLowerCase()
  const matched = accounts.filter(
    (a) =>
      !q ||
      a.name.toLowerCase().includes(q) ||
      (a.stickyNote ?? a.note ?? '').toLowerCase().includes(q) ||
      (a.groupId ? (groupMap[a.groupId] ?? '') : '').toLowerCase().includes(q) ||
      (a.lastUrl ?? '').toLowerCase().includes(q)
  )

  return (
    <div
      className="no-drag animate-fade-in fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="apple-glass w-full max-w-lg overflow-hidden rounded-[22px] border border-[var(--a-border-strong)]"
        style={{ boxShadow: 'var(--a-shadow-float)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[var(--a-border)] px-5 py-3.5">
          <Search className="size-4 text-[var(--a-muted)]" strokeWidth={1.75} />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && matched[0]) {
                onSelectAccount(matched[0].id)
                onClose()
              }
            }}
            placeholder="Spotlight 搜索账号、分组或彩色便利贴关键词…"
            className="w-full bg-transparent text-sm text-[var(--a-text)] placeholder:text-[var(--a-subtle)] outline-none select-text"
          />
          <kbd className="rounded-full border border-[var(--a-border)] px-2 py-0.5 font-mono text-[10px] text-[var(--a-muted)]">
            ESC
          </kbd>
        </div>

        <div className="max-h-72 overflow-y-auto p-2">
          {matched.map((acc, idx) => (
            <button
              key={acc.id}
              type="button"
              onClick={() => {
                onSelectAccount(acc.id)
                onClose()
              }}
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--a-hover)]"
            >
              <div className="flex min-w-0 items-center gap-3">
                <AccountAvatar name={acc.name} color={acc.color} size="sm" />
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{acc.name}</div>
                  {(acc.stickyNote || acc.note) && (
                    <div className="truncate text-[11px] text-[var(--a-muted)]">
                      {acc.stickyNote || acc.note}
                    </div>
                  )}
                </div>
              </div>
              {idx < 9 && (
                <kbd className="font-mono text-[11px] text-[var(--a-subtle)]">Ctrl+{idx + 1}</kbd>
              )}
            </button>
          ))}

          {matched.length === 0 && (
            <div className="py-6 text-center text-xs text-[var(--a-muted)]">
              没有找到匹配的账号空间
            </div>
          )}

          <div className="mt-1 border-t border-[var(--a-border)] pt-1">
            <button
              type="button"
              onClick={() => {
                onSelectGrid()
                onClose()
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <Grid3x3 className="size-3.5" strokeWidth={1.75} />
              打开同屏分屏监控墙（1×2 / 2×2 / 3×3）
            </button>
            <button
              type="button"
              onClick={() => {
                onSelectOverview()
                onClose()
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2 text-left text-xs font-medium text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <LayoutDashboard className="size-3.5" strokeWidth={1.75} />
              返回 Bento 便签总览墙
            </button>
            <button
              type="button"
              onClick={() => {
                onClose()
                onNewAccount()
              }}
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-xs font-medium text-[var(--a-accent)] transition-colors hover:bg-[var(--a-hover)]"
            >
              <span className="inline-flex items-center gap-2">
                <Plus className="size-3.5" strokeWidth={1.75} />
                新建独立 Muse 账号空间…
              </span>
              <kbd className="font-mono text-[11px]">Ctrl+N</kbd>
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
