import { Grid3x3, LayoutDashboard, Minimize2, Search, Square } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api } from '@/lib/api'
import type { MainMode } from './Sidebar'

interface Props {
  title: string
  /** 仅主窗口支持快速切换模式与呼出 Spotlight */
  mainMode?: MainMode
  onSelectMainMode?: (m: MainMode) => void
  onOpenSpotlight?: () => void
}

/**
 * 沉浸式全屏模式的顶部「灵动热区条」：
 * - 平时收缩成 6px 极细顶边与居中微光指示条（始终位于 WebContentsView 上方，绝不被网页吞事件）
 * - 鼠标触碰屏幕最顶部时流式向下展开 40px 控制栏（同步下推下方网页视口，100% 不被原生视图遮挡）
 * - 鼠标离开 350ms 后自动丝滑收起恢复满屏纯享
 */
export function FullscreenTopBar({
  title,
  mainMode,
  onSelectMainMode,
  onOpenSpotlight
}: Props) {
  // 刚进入沉浸全屏时自动展开 2.2 秒提示退出方式（流式位于网页上方，100% 不被原生视图遮挡）
  const [expanded, setExpanded] = useState(true)
  const hideTimer = useRef<number | null>(null)

  const clearTimer = (): void => {
    if (hideTimer.current !== null) {
      window.clearTimeout(hideTimer.current)
      hideTimer.current = null
    }
  }

  const show = (): void => {
    clearTimer()
    setExpanded(true)
  }

  const scheduleHide = (ms = 360): void => {
    clearTimer()
    hideTimer.current = window.setTimeout(() => setExpanded(false), ms)
  }

  useEffect(() => {
    hideTimer.current = window.setTimeout(() => setExpanded(false), 2200)
    return () => {
      if (hideTimer.current !== null) {
        window.clearTimeout(hideTimer.current)
        hideTimer.current = null
      }
    }
  }, [])

  if (!expanded) {
    return (
      <div
        onMouseEnter={show}
        title="鼠标移至此或按 F11 / 双击 Esc 退出沉浸全屏"
        className="flex h-1.5 shrink-0 cursor-pointer items-center justify-center bg-[var(--a-backdrop)] transition-colors hover:bg-[var(--a-hover)]"
      >
        <span className="h-1 w-20 rounded-full bg-[var(--a-border-strong)] opacity-60" />
      </div>
    )
  }

  return (
    <div
      onMouseEnter={show}
      onMouseLeave={() => scheduleHide(360)}
      className="flex h-10 shrink-0 items-center justify-between gap-3 border-b border-[var(--a-border)] bg-[var(--a-surface)] px-4 text-xs"
    >
      <div className="flex min-w-0 items-center gap-2">
        <span className="size-2 shrink-0 rounded-full bg-emerald-500" />
        <span className="truncate font-semibold tracking-tight">{title}</span>
        <span className="hidden text-[11px] text-[var(--a-subtle)] sm:inline">
          · 沉浸全屏中（F11 或双击 Esc 退出）
        </span>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {onOpenSpotlight && (
          <button
            type="button"
            onClick={() => {
              setExpanded(false)
              onOpenSpotlight()
            }}
            className="inline-flex h-7 items-center gap-1.5 rounded-full border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-3 text-[11px] font-medium text-[var(--a-muted)] hover:text-[var(--a-text)]"
          >
            <Search className="size-3" /> 换号 (Ctrl+K)
          </button>
        )}

        {mainMode && onSelectMainMode && (
          <div className="flex h-7 items-center rounded-full bg-[var(--a-surface-subtle)] p-0.5 text-[11px]">
            {(
              [
                ['grid', Grid3x3, '分屏'],
                ['bento', LayoutDashboard, '便签'],
                ['single', Square, '专注']
              ] as const
            ).map(([m, Icon, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => onSelectMainMode(m)}
                className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 font-medium"
                style={{
                  background: mainMode === m ? 'var(--a-surface)' : 'transparent',
                  color: mainMode === m ? 'var(--a-text)' : 'var(--a-muted)',
                  boxShadow: mainMode === m ? 'var(--a-shadow-card)' : 'none'
                }}
              >
                <Icon className="size-3" /> {label}
              </button>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => api.window.setFullscreen(false)}
          className="apple-pill-cta inline-flex h-7 items-center gap-1.5 px-3.5 text-[11px] font-medium"
        >
          <Minimize2 className="size-3.5" strokeWidth={1.75} />
          退出沉浸全屏
        </button>
      </div>
    </div>
  )
}
