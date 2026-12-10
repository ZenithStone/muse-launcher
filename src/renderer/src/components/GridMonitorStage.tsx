import {
  Bell,
  BellOff,
  ChevronDown,
  ChevronUp,
  Columns2,
  ExternalLink,
  Focus,
  Grid2x2,
  Grid3x3,
  Layers,
  Maximize2,
  Moon,
  PanelTopOpen,
  PictureInPicture2,
  RotateCw,
  Smartphone,
  Zap,
  ZoomIn
} from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { Account, Bounds, GridDensity } from '@shared/types'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'
import { ExpiryBadge, StickyNoteCard } from './StickyBadges'

interface Props {
  activeGroupId: string
  isFullscreen?: boolean
  onSelectGroup: (groupId: string) => void
  onEnterAccount: (id: string) => void
  onToast: (msg: string) => void
}

const ZOOM_PRESETS = [
  { value: 0, label: '自动缩放' },
  { value: 0.55, label: '55%' },
  { value: 0.65, label: '65%' },
  { value: 0.75, label: '75%' },
  { value: 0.85, label: '85%' },
  { value: 1, label: '100%' }
]

/** 根据当前分屏密度推荐最适合 Muse 对话阅读的原生缩放比例 */
function recommendedZoomFor(density: GridDensity): number {
  if (density === '3x3') return 0.65
  if (density === '2x2') return 0.75
  return 0.9
}

/**
 * 正式版多视图同屏监控墙（1×2 / 2×2 / 3×3）：
 * - 单行极简控制条，把纵向屏幕空间最大化让给对话内容
 * - 原生 Chromium 矢量缩放（setZoomFactor），清晰展示完整 Muse 对话流，切回单页自动恢复 100%
 * - 支持「竖屏长对话（云手机比例）」与「紧凑监控」两档高度 + 自由下滑与楼层快跳翻页
 */
export function GridMonitorStage({
  activeGroupId,
  isFullscreen = false,
  onSelectGroup,
  onEnterAccount,
  onToast
}: Props) {
  const { groups, accounts, settings, autoSleptIds } = useAccounts()
  const states = useViews((s) => s.states)

  const scrollRef = useRef<HTMLDivElement>(null)
  const slotRefs = useRef<Map<string, HTMLDivElement>>(new Map())
  const [groupSectionsEnabled, setGroupSectionsEnabled] = useState(false)
  const [currentPage, setCurrentPage] = useState(0)

  const theme = settings?.theme ?? 'light'
  const warnDays = settings?.expiryWarnDays ?? 7
  const gridZoomSetting = settings?.gridZoom ?? 0
  const gridTall = settings?.gridTall ?? true
  const autoSleptSet = useMemo(() => new Set(autoSleptIds), [autoSleptIds])

  const filtered = useMemo(
    () => (activeGroupId === 'all' ? accounts : accounts.filter((a) => a.groupId === activeGroupId)),
    [accounts, activeGroupId]
  )

  const density: GridDensity = useMemo(() => {
    const saved = settings?.groupGridPrefs?.[activeGroupId]
    if (saved) return saved
    if (filtered.length <= 2) return '1x2'
    if (filtered.length <= 4) return '2x2'
    return '3x3'
  }, [settings?.groupGridPrefs, activeGroupId, filtered.length])

  const effectiveZoom = gridZoomSetting > 0 ? gridZoomSetting : recommendedZoomFor(density)

  const setDensity = (d: GridDensity): void => {
    setCurrentPage(0)
    void api.settings.update({
      groupGridPrefs: { ...(settings?.groupGridPrefs ?? {}), [activeGroupId]: d }
    })
  }

  const activeGroup = groups.find((g) => g.id === activeGroupId)
  const activeGroupAllWatched =
    filtered.length > 0 && filtered.every((a) => a.watchActivity !== false)

  const perPage = density === '1x2' ? 2 : density === '2x2' ? 4 : 9
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.min(currentPage, totalPages - 1)

  /** 测量所有在线槽位与滚动容器的可视交集，连同原生缩放因子上报主进程 */
  const syncSlots = useCallback(() => {
    const container = scrollRef.current
    if (!container) return
    const clip = container.getBoundingClientRect()
    const next: Record<string, Bounds> = {}
    for (const [id, el] of slotRefs.current) {
      const st = useViews.getState().states[id]
      if (!st || st.detached) continue
      const r = el.getBoundingClientRect()
      const top = Math.max(r.top, clip.top)
      const bottom = Math.min(r.bottom, clip.bottom)
      const left = Math.max(r.left, clip.left)
      const right = Math.min(r.right, clip.right)
      if (bottom - top >= 48 && right - left >= 80) {
        next[id] = {
          x: Math.round(left),
          y: Math.round(top),
          width: Math.round(right - left),
          height: Math.round(bottom - top)
        }
      }
    }
    api.view.setGridSlots(next, effectiveZoom)
  }, [effectiveZoom])

  useLayoutEffect(() => {
    let raf = 0
    const schedule = (): void => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(syncSlots)
    }
    const container = scrollRef.current
    const ro = new ResizeObserver(schedule)
    if (container) ro.observe(container)
    window.addEventListener('resize', schedule)
    schedule()
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      window.removeEventListener('resize', schedule)
    }
  }, [syncSlots, filtered, density, groupSectionsEnabled, gridTall, isFullscreen, states])

  useEffect(() => {
    return () => {
      api.view.setGridSlots(null)
    }
  }, [])

  const jumpToPage = (pageIndex: number): void => {
    const el = scrollRef.current
    const target = Math.max(0, Math.min(totalPages - 1, pageIndex))
    setCurrentPage(target)
    if (!el) return
    const ratio = totalPages > 1 ? target / (totalPages - 1) : 0
    const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight)
    el.scrollTo({ top: Math.round(maxScroll * ratio), behavior: 'smooth' })
  }

  const handleScroll = (): void => {
    syncSlots()
    const el = scrollRef.current
    if (!el || totalPages <= 1) return
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll <= 10) return
    const idx = Math.round((el.scrollTop / maxScroll) * (totalPages - 1))
    if (idx !== currentPage) setCurrentPage(idx)
  }

  const handleFocusGroupOnly = async (groupId: string): Promise<void> => {
    const grp = groups.find((g) => g.id === groupId)
    onSelectGroup(groupId)
    setCurrentPage(0)
    const r = await api.view.focusGroupOnly(groupId)
    onToast(`已聚焦「${grp?.name ?? '该组'}」：唤醒 ${r.woke} 个，休眠其他组 ${r.slept} 个`)
  }

  const handleToggleGroupWatch = async (groupId: string): Promise<void> => {
    const grp = groups.find((g) => g.id === groupId)
    const list = accounts.filter((a) => a.groupId === groupId)
    const turnOn = !list.every((a) => a.watchActivity !== false)
    await Promise.all(list.map((a) => api.accounts.update(a.id, { watchActivity: turnOn })))
    onToast(turnOn ? `已开启「${grp?.name}」全组动静提醒` : `已将「${grp?.name}」全组静音`)
  }

  const handleSleepIdle = async (): Promise<void> => {
    const count = await api.view.sleepIdleNow()
    onToast(count > 0 ? `已休眠 ${count} 个后台空间释放内存` : '当前没有可休眠的后台空间')
  }

  const handleWakeVisible = async (): Promise<void> => {
    const count = await api.view.wakeAll(filtered.map((a) => a.id))
    onToast(count > 0 ? `已唤醒 ${count} 个休眠空间` : '当前分组空间均已在线')
  }

  const gridClass =
    density === '1x2' || density === '2x2'
      ? 'grid-cols-1 md:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  /** 竖屏长对话模式采用高挑云手机比例，彻底告别矮扁盒子压住 Muse 头像与聊天区 */
  const cellHeightClass =
    density === '1x2'
      ? isFullscreen
        ? 'h-[calc(100vh-88px)]'
        : 'h-[calc(100vh-146px)]'
      : density === '2x2'
        ? gridTall
          ? 'h-[520px]'
          : 'h-[400px]'
        : gridTall
          ? 'h-[460px]'
          : 'h-[340px]'

  const setSlotRef = (id: string) => (el: HTMLDivElement | null) => {
    if (el) slotRefs.current.set(id, el)
    else slotRefs.current.delete(id)
  }

  const renderTile = (acc: Account) => {
    const st = states[acc.id]
    const loaded = !!st
    const detached = !!st?.detached
    const hasUnread = (st?.unreadEvents ?? 0) > 0
    const isAutoSlept = !loaded && autoSleptSet.has(acc.id)

    return (
      <div
        key={acc.id}
        className={`apple-card flex flex-col overflow-hidden ${cellHeightClass}`}
        style={{
          borderColor: hasUnread ? 'var(--a-accent)' : 'var(--a-border)',
          boxShadow: hasUnread ? '0 0 0 1px var(--a-accent), var(--a-shadow-card)' : undefined
        }}
      >
        {/* 精简紧凑单行宫格头（32px 高，把空间全留给对话流） */}
        <div className="flex h-8 shrink-0 items-center justify-between gap-2 border-b border-[var(--a-border)] px-2.5">
          <div className="flex min-w-0 items-center gap-1.5">
            <span
              className="size-2 shrink-0 rounded-full"
              style={{ background: loaded ? acc.color : 'var(--a-subtle)' }}
            />
            <span className="truncate text-xs font-semibold tracking-tight">{acc.name}</span>
            {hasUnread && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-500">
                <span className="size-1.5 animate-ping rounded-full bg-indigo-500" />
                新动静
              </span>
            )}
            <ExpiryBadge expiresAt={acc.expiresAt} warnDays={warnDays} compact />
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() =>
                void api.accounts.update(acc.id, { watchActivity: acc.watchActivity === false })
              }
              title={acc.watchActivity === false ? '点击开启网页动静提醒' : '已开启网页动静提醒'}
              className="rounded-full p-1 transition-colors hover:bg-[var(--a-hover)]"
              style={{
                color: acc.watchActivity === false ? 'var(--a-subtle)' : 'var(--a-accent)'
              }}
            >
              {acc.watchActivity === false ? (
                <BellOff className="size-3" />
              ) : (
                <Bell className="size-3" />
              )}
            </button>
            {loaded && !detached && (
              <button
                type="button"
                onClick={() => api.view.navigate(acc.id, 'reload')}
                title="刷新该窗口"
                className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)]"
              >
                <RotateCw className={`size-3 ${st.loading ? 'animate-spin' : ''}`} />
              </button>
            )}
            <button
              type="button"
              onClick={() => (loaded ? api.view.unload(acc.id) : api.view.wake(acc.id))}
              title={loaded ? '休眠释放内存' : '唤醒加载页面'}
              className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)]"
            >
              <Moon className="size-3" />
            </button>
            <button
              type="button"
              onClick={() => (detached ? api.view.attach(acc.id) : api.view.detach(acc.id))}
              title={detached ? '收回主窗口' : '独立窗口打开'}
              className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)]"
            >
              {detached ? (
                <PanelTopOpen className="size-3" />
              ) : (
                <PictureInPicture2 className="size-3" />
              )}
            </button>
            <button
              type="button"
              onClick={() => onEnterAccount(acc.id)}
              title="放大进入专注舞台"
              className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)]"
            >
              <Maximize2 className="size-3" />
            </button>
          </div>
        </div>

        {/* 原生网页槽位（无多余内边距浪费空间） */}
        <div className="relative flex min-h-0 flex-1 flex-col p-1.5">
          {!loaded ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-[var(--a-surface-subtle)] p-4 text-center">
              <Moon className="size-5 text-[var(--a-subtle)]" strokeWidth={1.5} />
              <div className="text-xs font-medium text-[var(--a-muted)]">
                {isAutoSlept ? '闲置已自动休眠（不占内存）' : '已休眠（登录态已保留）'}
              </div>
              <button
                type="button"
                onClick={() => api.view.wake(acc.id)}
                className="rounded-full border border-[var(--a-border-strong)] bg-[var(--a-surface)] px-3.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
              >
                点击唤醒实时画面
              </button>
            </div>
          ) : detached ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl bg-[var(--a-surface-subtle)] p-4 text-center">
              <ExternalLink className="size-5 text-blue-500" strokeWidth={1.5} />
              <div className="text-xs font-medium text-[var(--a-muted)]">正在独立窗口中运行</div>
              <button
                type="button"
                onClick={() => api.view.attach(acc.id)}
                className="rounded-full border border-[var(--a-border-strong)] bg-[var(--a-surface)] px-3.5 py-1 text-[11px] font-medium"
              >
                收回到此分屏格
              </button>
            </div>
          ) : (
            <div
              ref={setSlotRef(acc.id)}
              className="min-h-0 flex-1 overflow-hidden rounded-xl bg-[var(--a-surface-subtle)]"
            />
          )}

          {(acc.stickyNote || acc.note) && acc.stickyColor !== 'none' && (
            <div className="mt-1.5 shrink-0">
              <StickyNoteCard account={acc} theme={theme} compact />
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-[var(--a-backdrop)]">
      {/* 合并后的单行超紧凑控制条（释放最大纵向空间给多账号对话） */}
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-[var(--a-border)] bg-[var(--a-surface)] px-3.5 py-1.5">
        {/* 左：分组筛选胶囊 + 紧凑楼层翻页 */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectGroup('all')
              setCurrentPage(0)
            }}
            className="h-7 rounded-full px-2.5 text-[11px] font-medium transition-colors"
            style={{
              background: activeGroupId === 'all' ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
              color: activeGroupId === 'all' ? 'var(--a-cta-fg)' : 'var(--a-muted)'
            }}
          >
            全部 ({accounts.length})
          </button>
          {groups.map((g) => {
            const cnt = accounts.filter((a) => a.groupId === g.id).length
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => {
                  onSelectGroup(g.id)
                  setCurrentPage(0)
                }}
                className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[11px] font-medium transition-colors"
                style={{
                  background: activeGroupId === g.id ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                  color: activeGroupId === g.id ? 'var(--a-cta-fg)' : 'var(--a-muted)'
                }}
              >
                <span className="size-1.5 rounded-full" style={{ background: g.color }} />
                {g.name} ({cnt})
              </button>
            )
          })}

          {totalPages > 1 && (
            <div className="ml-1 flex items-center gap-1 border-l border-[var(--a-border)] pl-2">
              <button
                type="button"
                disabled={safePage === 0}
                onClick={() => jumpToPage(safePage - 1)}
                className="flex size-6 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface-subtle)] disabled:opacity-30"
                title="上一屏"
              >
                <ChevronUp className="size-3.5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => {
                const start = i * perPage + 1
                const end = Math.min(filtered.length, (i + 1) * perPage)
                const active = i === safePage
                return (
                  <button
                    key={i}
                    type="button"
                    onClick={() => jumpToPage(i)}
                    className="tabular-nums h-6 rounded-full px-2 text-[10px] font-medium transition-all"
                    style={{
                      background: active ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                      color: active ? 'var(--a-cta-fg)' : 'var(--a-muted)'
                    }}
                  >
                    {start === end ? start : `${start}-${end}`}
                  </button>
                )
              })}
              <button
                type="button"
                disabled={safePage >= totalPages - 1}
                onClick={() => jumpToPage(safePage + 1)}
                className="flex size-6 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface-subtle)] disabled:opacity-30"
                title="下一屏"
              >
                <ChevronDown className="size-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* 右：原生缩放比例 + 竖屏高挑/紧凑高度 + 组级动作 + 1×2/2×2/3×3 密度 */}
        <div className="flex flex-wrap items-center gap-1.5">
          {/* 原生清晰缩放选择器 */}
          <label
            title="同比例缩小分屏网页，完整清晰看清对话流（切回单页自动恢复 100%）"
            className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-2 text-[11px] text-[var(--a-muted)]"
          >
            <ZoomIn className="size-3 shrink-0" />
            <select
              value={gridZoomSetting}
              onChange={(e) => void api.settings.update({ gridZoom: Number(e.target.value) })}
              className="bg-transparent text-[11px] font-medium text-[var(--a-text)] outline-none"
            >
              {ZOOM_PRESETS.map((z) => (
                <option
                  key={z.value}
                  value={z.value}
                  style={{ background: 'var(--a-surface)', color: 'var(--a-text)' }}
                >
                  {z.value === 0 ? `自动 ${Math.round(recommendedZoomFor(density) * 100)}%` : z.label}
                </option>
              ))}
            </select>
          </label>

          {/* 竖屏云手机长对话 / 紧凑高度切换 */}
          {density !== '1x2' && (
            <button
              type="button"
              onClick={() => void api.settings.update({ gridTall: !gridTall })}
              title={
                gridTall
                  ? '当前为竖屏长对话比例（适配 Muse 竖屏聊天），点击切回紧凑高度'
                  : '点击切换为竖屏长对话高挑比例'
              }
              className="inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition-colors"
              style={{
                borderColor: gridTall ? 'var(--a-accent)' : 'var(--a-border)',
                color: gridTall ? 'var(--a-accent)' : 'var(--a-muted)'
              }}
            >
              <Smartphone className="size-3" />
              {gridTall ? '竖屏对话' : '紧凑'}
            </button>
          )}

          {activeGroup ? (
            <>
              <button
                type="button"
                onClick={() => void handleFocusGroupOnly(activeGroup.id)}
                className="inline-flex h-7 items-center gap-1 rounded-full bg-[var(--a-accent-soft)] px-2.5 text-[11px] font-semibold text-[var(--a-accent)]"
                title="仅唤醒本组并休眠其他组"
              >
                <Focus className="size-3" /> 仅本组在线
              </button>
              <button
                type="button"
                onClick={() => void handleToggleGroupWatch(activeGroup.id)}
                className="inline-flex h-7 items-center gap-1 rounded-full border border-[var(--a-border)] px-2 text-[11px] text-[var(--a-muted)]"
                title={activeGroupAllWatched ? '本组静音' : '本组全开提醒'}
              >
                {activeGroupAllWatched ? (
                  <BellOff className="size-3" />
                ) : (
                  <Bell className="size-3" />
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setGroupSectionsEnabled((v) => !v)}
                className="inline-flex h-7 items-center gap-1 rounded-full border px-2 text-[11px] font-medium"
                style={{
                  borderColor: groupSectionsEnabled ? 'var(--a-accent)' : 'var(--a-border)',
                  color: groupSectionsEnabled ? 'var(--a-accent)' : 'var(--a-muted)'
                }}
                title="开启/关闭按分组横幅分区（关闭后紧密排满整行无空位）"
              >
                <Layers className="size-3" />
                {groupSectionsEnabled ? '分区开' : '满排'}
              </button>
              <button
                type="button"
                onClick={() => void handleSleepIdle()}
                title="休眠后台未显示空间"
                className="inline-flex h-7 items-center rounded-full border border-[var(--a-border)] px-2 text-[var(--a-muted)]"
              >
                <Moon className="size-3" />
              </button>
              <button
                type="button"
                onClick={() => void handleWakeVisible()}
                title="唤醒全部休眠空间"
                className="inline-flex h-7 items-center rounded-full border border-[var(--a-border)] px-2 text-[var(--a-muted)]"
              >
                <Zap className="size-3" />
              </button>
            </>
          )}

          {/* 1×2 / 2×2 / 3×3 密度切换 */}
          <div className="flex h-7 items-center rounded-full bg-[var(--a-surface-subtle)] p-0.5 text-[11px]">
            {(
              [
                ['1x2', Columns2, '1×2'],
                ['2x2', Grid2x2, '2×2'],
                ['3x3', Grid3x3, '3×3']
              ] as const
            ).map(([d, Icon, label]) => (
              <button
                key={d}
                type="button"
                onClick={() => setDensity(d)}
                className="inline-flex h-6 items-center gap-1 rounded-full px-2 font-medium transition-all"
                style={{
                  background: density === d ? 'var(--a-surface)' : 'transparent',
                  boxShadow: density === d ? 'var(--a-shadow-card)' : 'none'
                }}
              >
                <Icon className="size-3" /> {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 可自由下滑的主监控画布 */}
      <div ref={scrollRef} onScroll={handleScroll} className="min-h-0 flex-1 overflow-y-auto p-2.5">
        {activeGroupId === 'all' && groupSectionsEnabled ? (
          <div className="space-y-4 pb-6">
            {groups.map((grp) => {
              const list = accounts.filter((a) => a.groupId === grp.id)
              if (list.length === 0) return null
              const onlineCnt = list.filter((a) => !!states[a.id]).length
              return (
                <section key={grp.id} className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface)] px-3.5 py-1.5">
                    <div className="flex items-center gap-2">
                      <span className="size-2 rounded-full" style={{ background: grp.color }} />
                      <span className="text-xs font-semibold tracking-tight">{grp.name}</span>
                      <span className="tabular-nums rounded-full bg-[var(--a-surface-subtle)] px-2 py-0.5 text-[10px] text-[var(--a-muted)]">
                        {onlineCnt}/{list.length} 在线
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => void handleFocusGroupOnly(grp.id)}
                        className="inline-flex h-6 items-center gap-1 rounded-full bg-[var(--a-accent-soft)] px-2.5 text-[11px] font-medium text-[var(--a-accent)]"
                      >
                        <Focus className="size-3" /> 只看本组并休眠他组
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onSelectGroup(grp.id)
                          setCurrentPage(0)
                        }}
                        className="inline-flex h-6 items-center rounded-full border border-[var(--a-border)] px-2.5 text-[11px] font-medium text-[var(--a-muted)]"
                      >
                        单独铺开 →
                      </button>
                    </div>
                  </div>
                  <div className={`grid gap-2.5 ${gridClass}`}>{list.map(renderTile)}</div>
                </section>
              )
            })}
          </div>
        ) : (
          <div className={`grid gap-2.5 pb-6 ${gridClass}`}>{filtered.map(renderTile)}</div>
        )}
      </div>
    </div>
  )
}
