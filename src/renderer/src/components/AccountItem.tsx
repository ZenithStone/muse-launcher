import {
  Download,
  Edit3,
  ExternalLink,
  Moon,
  MoreHorizontal,
  PictureInPicture2
} from 'lucide-react'
import type { DragEvent } from 'react'
import { daysUntilExpiry, STICKY_STYLES } from '@shared/constants'
import type { Account, ViewState } from '@shared/types'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { AccountAvatar } from './AccountAvatar'

interface Props {
  account: Account
  index: number
  active: boolean
  state?: ViewState
  autoSlept: boolean
  warnDays: number
  collapsed: boolean
  dragOver: boolean
  onSelect: () => void
  onEdit: () => void
  onDragStart: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDrop: (e: DragEvent) => void
  onDragEnd: () => void
}

function statusText(state: ViewState | undefined, autoSlept: boolean): string {
  if (!state) return autoSlept ? '自动休眠 · 省内存' : '已休眠 · 未加载'
  if (state.detached) return '独立小窗运行中'
  if (state.loading) return '加载中…'
  if (state.downloading > 0) return `下载中 ${state.downloading} 个`
  return '在线运行'
}

export function AccountItem({
  account,
  index,
  active,
  state,
  autoSlept,
  warnDays,
  collapsed,
  dragOver,
  onSelect,
  onEdit,
  ...drag
}: Props) {
  const loaded = !!state
  const unread = state?.unreadEvents ?? 0
  const expDays = daysUntilExpiry(account.expiresAt)
  const isExpiring = expDays !== null && expDays <= warnDays
  const noteText = (account.stickyNote ?? account.note ?? '').trim()
  const stickyDot =
    account.stickyColor && account.stickyColor !== 'none' && noteText
      ? STICKY_STYLES[account.stickyColor].dot
      : null

  const menu = (e: React.MouseEvent): void => {
    e.preventDefault()
    e.stopPropagation()
    api.accounts.showContextMenu(account.id)
  }

  return (
    <div
      draggable
      onDragStart={drag.onDragStart}
      onDragOver={drag.onDragOver}
      onDrop={drag.onDrop}
      onDragEnd={drag.onDragEnd}
      onClick={onSelect}
      onContextMenu={menu}
      title={
        collapsed
          ? `${account.name}（${statusText(state, autoSlept)}）${noteText ? `\n便签：${noteText}` : ''}`
          : noteText || undefined
      }
      className={cn(
        'no-drag group relative flex cursor-pointer items-center gap-2.5 rounded-2xl transition-all',
        collapsed ? 'mx-auto size-11 justify-center' : 'px-2 py-1.5',
        active
          ? 'bg-[var(--a-surface)] shadow-[var(--a-shadow-card)]'
          : 'hover:bg-[var(--a-hover)]',
        dragOver && 'ring-1 ring-[var(--a-accent)]'
      )}
    >
      <div className="relative shrink-0">
        <AccountAvatar
          name={account.name}
          color={account.color}
          className={cn('size-8 rounded-xl', !loaded && 'opacity-45 saturate-50')}
        />
        {unread > 0 && (
          <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white shadow">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
        {loaded && (
          <span
            className={cn(
              'absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2 border-[var(--a-surface)]',
              state.loading
                ? 'animate-pulse bg-amber-400'
                : state.detached
                  ? 'bg-blue-500'
                  : 'bg-emerald-500'
            )}
          />
        )}
      </div>

      {!collapsed && (
        <>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span
                className={cn(
                  'truncate text-xs tracking-tight',
                  active
                    ? 'font-semibold text-[var(--a-text)]'
                    : loaded
                      ? 'font-medium text-[var(--a-text)]'
                      : 'font-medium text-[var(--a-muted)]'
                )}
              >
                {account.name}
              </span>
              {stickyDot && (
                <span
                  className="size-2 shrink-0 rounded-[3px]"
                  style={{ background: stickyDot }}
                  title={`便利贴：${noteText}`}
                />
              )}
              {isExpiring && (
                <span
                  className="shrink-0 rounded px-1 text-[9px] font-semibold"
                  style={{
                    background:
                      expDays! < 0 ? 'rgba(239,68,68,0.16)' : 'rgba(245,158,11,0.18)',
                    color: expDays! < 0 ? '#dc2626' : '#d97706'
                  }}
                >
                  {expDays! < 0 ? '过期' : `${expDays}天`}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-[var(--a-muted)]">
              {state?.detached && <ExternalLink className="size-2.5 text-blue-500" />}
              {!!state?.downloading && <Download className="size-2.5 text-[var(--a-accent)]" />}
              <span className="truncate">
                {!loaded || state?.downloading || state?.detached
                  ? statusText(state, autoSlept)
                  : noteText || statusText(state, autoSlept)}
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center">
            {index < 9 && (
              <kbd className="mr-0.5 font-mono text-[10px] text-[var(--a-subtle)] group-hover:hidden">
                ^{index + 1}
              </kbd>
            )}
            <div
              className="hidden items-center gap-0.5 group-hover:flex"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                title="编辑便签 / 分组 / 到期日"
                onClick={onEdit}
                className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <Edit3 className="size-3" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                title={state?.detached ? '收回到主窗口' : '剥离为独立小窗'}
                onClick={() =>
                  state?.detached ? api.view.attach(account.id) : api.view.detach(account.id)
                }
                className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <PictureInPicture2 className="size-3" strokeWidth={1.75} />
              </button>
              {loaded && (
                <button
                  type="button"
                  title="休眠释放内存（保留登录态）"
                  onClick={() => api.view.unload(account.id)}
                  className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
                >
                  <Moon className="size-3" strokeWidth={1.75} />
                </button>
              )}
              <button
                type="button"
                title="更多操作"
                onClick={menu}
                className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
              >
                <MoreHorizontal className="size-3" strokeWidth={1.75} />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
