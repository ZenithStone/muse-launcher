import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Download,
  Grid3x3,
  Home,
  LayoutDashboard,
  Lock,
  Maximize2,
  PanelTopOpen,
  PictureInPicture2,
  RotateCw,
  Square,
  X
} from 'lucide-react'
import type { Account, ViewState } from '@shared/types'
import { api } from '@/lib/api'
import { prettyUrl } from '@/lib/utils'
import { useAccounts } from '@/store/accounts'
import { AccountAvatar } from './AccountAvatar'
import type { MainMode } from './Sidebar'

interface Props {
  account?: Account
  state?: ViewState
  mode: 'main' | 'single'
  nativeFullscreen?: boolean
  mainMode?: MainMode
  onSelectMainMode?: (m: MainMode) => void
  onOpenDownloads?: () => void
  onOpenActivity?: () => void
}

function NavButton({
  title,
  disabled,
  onClick,
  children
}: {
  title: string
  disabled?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className="no-drag flex size-8 items-center justify-center rounded-full text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)] disabled:pointer-events-none disabled:opacity-30 [&_svg]:size-4"
    >
      {children}
    </button>
  )
}

/** 顶部 Apple 胶囊导航标题栏（透明融入托盘背景，右侧为 Windows 原生三键留白） */
export function Toolbar({
  account,
  state,
  mode,
  nativeFullscreen = false,
  mainMode = 'single',
  onSelectMainMode,
  onOpenDownloads,
  onOpenActivity
}: Props) {
  const isMac = api.platform === 'darwin'
  const { downloads, notifications } = useAccounts()
  const activeDownloads = downloads.filter((d) => d.state === 'progressing').length
  const unreadNotifs = notifications.filter((n) => !n.read).length

  const id = account?.id
  const nav = (a: Parameters<typeof api.view.navigate>[1]) => () => id && api.view.navigate(id, a)
  const isSingleStage = mode === 'single' || mainMode === 'single'
  const usable = isSingleStage && !!id && !!state && (mode === 'single' || !state.detached)

  return (
    <header
      className={`drag relative flex h-12 shrink-0 items-center gap-1.5 ${
        isMac
          ? mode === 'single' && !nativeFullscreen
            ? 'pr-1.5 pl-[74px]'
            : 'pr-1.5 pl-1'
          : 'pr-[146px] pl-1'
      }`}
    >
      {mode === 'single' && account && (
        <div className="mr-1.5 flex items-center gap-2 pl-2">
          <AccountAvatar name={account.name} color={account.color} size="sm" />
          <span className="max-w-40 truncate text-[13px] font-semibold tracking-tight">
            {account.name}
          </span>
        </div>
      )}

      <NavButton title="后退 (Alt+←)" disabled={!usable || !state?.canGoBack} onClick={nav('back')}>
        <ArrowLeft strokeWidth={1.75} />
      </NavButton>
      <NavButton
        title="前进 (Alt+→)"
        disabled={!usable || !state?.canGoForward}
        onClick={nav('forward')}
      >
        <ArrowRight strokeWidth={1.75} />
      </NavButton>
      {state?.loading && usable ? (
        <NavButton title="停止加载" onClick={nav('stop')}>
          <X strokeWidth={1.75} />
        </NavButton>
      ) : (
        <NavButton title="刷新 (Ctrl+R)" disabled={!usable} onClick={nav('reload')}>
          <RotateCw strokeWidth={1.75} />
        </NavButton>
      )}
      <NavButton title="回到 Muse 首页" disabled={!usable} onClick={nav('home')}>
        <Home strokeWidth={1.75} />
      </NavButton>

      {/* 居中胶囊地址条 */}
      <div className="no-drag relative ml-1 flex h-8 max-w-[460px] min-w-0 flex-1 items-center justify-between gap-2 overflow-hidden rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-3.5 shadow-[var(--a-shadow-card)]">
        <div className="flex min-w-0 items-center gap-2">
          {mainMode === 'grid' && mode === 'main' ? (
            <>
              <Grid3x3 className="size-3.5 shrink-0 text-[var(--a-accent)]" strokeWidth={1.75} />
              <span className="truncate text-xs font-medium text-[var(--a-muted)]">
                muse://monitor/multi-grid
              </span>
            </>
          ) : mainMode === 'bento' && mode === 'main' ? (
            <>
              <LayoutDashboard
                className="size-3.5 shrink-0 text-[var(--a-accent)]"
                strokeWidth={1.75}
              />
              <span className="truncate text-xs font-medium text-[var(--a-muted)]">
                muse://workspace/bento-notes
              </span>
            </>
          ) : state?.url ? (
            <>
              <Lock className="size-3 shrink-0 text-emerald-500" strokeWidth={1.75} />
              <span className="truncate text-xs text-[var(--a-muted)] select-text">
                {prettyUrl(state.url)}
              </span>
            </>
          ) : (
            <span className="truncate text-xs text-[var(--a-subtle)]">
              {account ? '点击进入空间加载 muse.ai' : '未选择账号'}
            </span>
          )}
        </div>

        {isSingleStage && account && mode === 'main' && (
          <span className="hidden items-center gap-1.5 font-mono text-[10px] text-[var(--a-subtle)] md:inline-flex">
            <span
              className="size-1.5 shrink-0 rounded-full"
              style={{ background: account.color }}
            />
            {account.name}
          </span>
        )}

        {usable && state?.loading && (
          <span className="absolute inset-x-0 bottom-0 h-0.5 overflow-hidden">
            <span className="animate-progress block h-full w-1/4 bg-[var(--a-accent)]" />
          </span>
        )}
      </div>

      <div className="flex-1" />

      {/* 主窗口右侧：分屏监控 / Bento 便签 / 专注舞台 三段胶囊 */}
      {mode === 'main' && onSelectMainMode && (
        <div className="no-drag flex h-8 items-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] p-0.5 shadow-[var(--a-shadow-card)]">
          {(
            [
              ['grid', Grid3x3, '分屏墙'],
              ['bento', LayoutDashboard, '便签总览'],
              ['single', Square, '专注舞台']
            ] as const
          ).map(([m, Icon, label]) => (
            <button
              key={m}
              type="button"
              onClick={() => onSelectMainMode(m)}
              className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all"
              style={{
                background: mainMode === m ? 'var(--a-active)' : 'transparent',
                color: mainMode === m ? 'var(--a-text)' : 'var(--a-muted)'
              }}
            >
              <Icon className="size-3.5" strokeWidth={1.75} />
              <span className="hidden xl:inline">{label}</span>
            </button>
          ))}
        </div>
      )}

      {/* 动静提醒铃铛 */}
      {mode === 'main' && onOpenActivity && (
        <button
          type="button"
          onClick={onOpenActivity}
          title="后台任务完成 / 网页动静提醒中心"
          className="no-drag relative inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium shadow-[var(--a-shadow-card)] transition-colors"
          style={{
            background: unreadNotifs > 0 ? 'var(--a-accent-soft)' : 'var(--a-surface)',
            borderColor: unreadNotifs > 0 ? 'var(--a-accent)' : 'var(--a-border)',
            color: unreadNotifs > 0 ? 'var(--a-accent)' : 'var(--a-text)'
          }}
        >
          <Bell className="size-3.5" strokeWidth={1.75} />
          {unreadNotifs > 0 && <span className="tabular-nums font-semibold">{unreadNotifs}</span>}
        </button>
      )}

      {/* 下载分流中心 */}
      {mode === 'main' && onOpenDownloads && (
        <button
          type="button"
          onClick={onOpenDownloads}
          title="下载自动分流归档中心"
          className="no-drag relative inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-2.5 text-xs font-medium text-[var(--a-text)] shadow-[var(--a-shadow-card)] transition-colors hover:border-[var(--a-border-strong)]"
        >
          <Download className="size-3.5" strokeWidth={1.75} />
          <span className="tabular-nums">{downloads.length}</span>
          {activeDownloads > 0 && (
            <span className="size-1.5 animate-pulse rounded-full bg-[var(--a-accent)]" />
          )}
        </button>
      )}

      {/* 沉浸式全屏入口按钮（主窗口与独立小窗均支持） */}
      <button
        type="button"
        title={isMac ? '沉浸式全屏模式 (⌘+Shift+F / F11)' : '沉浸式全屏模式 (F11 / Ctrl+Shift+F)'}
        onClick={() => api.window.toggleFullscreen()}
        className="no-drag inline-flex size-8 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] text-[var(--a-muted)] shadow-[var(--a-shadow-card)] transition-colors hover:border-[var(--a-border-strong)] hover:text-[var(--a-text)]"
      >
        <Maximize2 className="size-3.5" strokeWidth={1.75} />
      </button>

      {/* 独立窗口弹出 / 收回 */}
      {isSingleStage && id && state && (
        mode === 'main' ? (
          <button
            type="button"
            title={state.detached ? '收回到主窗口' : '剥离为独立小窗'}
            onClick={() => (state.detached ? api.view.attach(id) : api.view.detach(id))}
            className="no-drag inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-2.5 text-xs font-medium text-[var(--a-text)] shadow-[var(--a-shadow-card)] transition-colors hover:border-[var(--a-border-strong)]"
          >
            {state.detached ? (
              <PanelTopOpen className="size-3.5" strokeWidth={1.75} />
            ) : (
              <PictureInPicture2 className="size-3.5" strokeWidth={1.75} />
            )}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => api.view.attach(id)}
            className="no-drag inline-flex h-8 items-center gap-1.5 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-3 text-xs font-medium text-[var(--a-text)] shadow-[var(--a-shadow-card)] transition-colors hover:border-[var(--a-border-strong)]"
          >
            <PanelTopOpen className="size-3.5" strokeWidth={1.75} />
            收回主舞台
          </button>
        )
      )}
    </header>
  )
}
