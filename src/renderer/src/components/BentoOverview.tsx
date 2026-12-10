import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  Cpu,
  FolderCheck,
  Grid3x3,
  Moon,
  PictureInPicture2,
  Plus,
  ShieldCheck,
  Sparkles,
  Zap
} from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { daysUntilExpiry } from '@shared/constants'
import type { Account } from '@shared/types'
import { api } from '@/lib/api'
import { prettyUrl } from '@/lib/utils'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'
import { AccountAvatar } from './AccountAvatar'
import { ExpiryBadge, StickyNoteCard } from './StickyBadges'

/** Magic UI 鼠标跟随径向微光卡片 */
function SpotlightCard({
  children,
  className = '',
  onClick
}: {
  children: React.ReactNode
  className?: string
  onClick?: () => void
}) {
  const [pos, setPos] = useState({ x: 0, y: 0, opacity: 0 })
  const handleMove = (e: MouseEvent<HTMLDivElement>): void => {
    const rect = e.currentTarget.getBoundingClientRect()
    setPos({ x: e.clientX - rect.left, y: e.clientY - rect.top, opacity: 1 })
  }

  return (
    <div
      onClick={onClick}
      onMouseMove={handleMove}
      onMouseLeave={() => setPos((p) => ({ ...p, opacity: 0 }))}
      className={`apple-card apple-card-interactive relative overflow-hidden ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          opacity: pos.opacity,
          background: `radial-gradient(380px circle at ${pos.x}px ${pos.y}px, var(--a-spotlight), transparent 70%)`
        }}
      />
      <div className="relative h-full">{children}</div>
    </div>
  )
}

interface Props {
  activeGroupId: string
  onSelectGroup: (groupId: string) => void
  onEnterAccount: (id: string) => void
  onEditAccount: (acc: Account) => void
  onCreate: () => void
  onCreateGroup: () => void
  onOpenDownloads: () => void
  onOpenGrid: () => void
  onToast: (msg: string) => void
}

/** V2 Bento 便签总览与到期看板 */
export function BentoOverview({
  activeGroupId,
  onSelectGroup,
  onEnterAccount,
  onEditAccount,
  onCreate,
  onCreateGroup,
  onOpenDownloads,
  onOpenGrid,
  onToast
}: Props) {
  const { groups, accounts, downloads, settings, autoSleptIds } = useAccounts()
  const states = useViews((s) => s.states)

  const theme = settings?.theme ?? 'light'
  const warnDays = settings?.expiryWarnDays ?? 7
  const sleepMinutes = settings?.autoSleepMinutes ?? 30
  const autoSleptSet = new Set(autoSleptIds)

  const loadedIds = Object.keys(states)
  const sleepingCount = Math.max(0, accounts.length - loadedIds.length)

  const expiringAccounts = accounts.filter((a) => {
    const d = daysUntilExpiry(a.expiresAt)
    return d !== null && d <= warnDays
  })

  const filtered =
    activeGroupId === 'all' ? accounts : accounts.filter((a) => a.groupId === activeGroupId)
  const groupMap = Object.fromEntries(groups.map((g) => [g.id, g]))

  const sleepNow = async (): Promise<void> => {
    const n = await api.view.sleepIdleNow()
    onToast(n > 0 ? `已休眠 ${n} 个后台空间释放内存` : '当前没有可休眠的后台空间')
  }

  return (
    <div className="h-full overflow-y-auto px-7 py-8">
      <div className="mx-auto max-w-6xl space-y-7">
        {/* 顶部标题与动作胶囊 */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--a-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--a-accent)]">
              <Sparkles className="size-3.5" strokeWidth={1.75} />
              Muse Studio V2 · 分组 · 彩色便签 · 3×3 同屏监控
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[28px]">
              掌控全部 {accounts.length} 个 Muse 创作空间
            </h1>
            <p className="mt-1 text-sm text-[var(--a-muted)]">
              彩色便利贴与到期提醒一目了然，闲置自动休眠省内存，点击任意卡片即可进入。
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenGrid}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-[var(--a-border-strong)] bg-[var(--a-surface)] px-4 text-xs font-medium transition-colors hover:bg-[var(--a-hover)]"
            >
              <Grid3x3 className="size-4" strokeWidth={1.75} />
              打开同屏分屏墙
            </button>
            <button
              type="button"
              onClick={onCreate}
              className="apple-pill-cta inline-flex h-10 items-center gap-2 px-5 text-xs font-medium shadow-xs"
            >
              <Plus className="size-4" strokeWidth={1.75} />
              新建账号空间
            </button>
          </div>
        </div>

        {/* 即将到期 / 已过期集中预警横幅 */}
        {expiringAccounts.length > 0 && (
          <div
            className="flex flex-wrap items-center gap-2 rounded-2xl border px-4 py-3 text-xs"
            style={{
              background: theme === 'dark' ? 'rgba(245, 158, 11, 0.11)' : '#fffbeb',
              borderColor: theme === 'dark' ? 'rgba(245, 158, 11, 0.28)' : '#fde68a'
            }}
          >
            <AlertTriangle className="size-4 shrink-0 text-amber-500" strokeWidth={1.75} />
            <span className="font-semibold">
              {expiringAccounts.length} 个账号即将到期或已过期（提前 {warnDays} 天预警）：
            </span>
            {expiringAccounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onEditAccount(acc)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-2.5 py-0.5 font-medium transition-opacity hover:opacity-80"
              >
                <span className="size-2 rounded-full" style={{ background: acc.color }} />
                {acc.name}
                <ExpiryBadge expiresAt={acc.expiresAt} warnDays={warnDays} compact />
              </button>
            ))}
          </div>
        )}

        {/* 上层 Bento 核心指标网格 */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div
            className="flex flex-col justify-between rounded-[20px] border border-[var(--a-border)] p-5 md:col-span-5"
            style={{ background: 'var(--a-hero-dark)', color: 'var(--a-hero-dark-fg)' }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--a-hero-dark-muted)' }}
              >
                SESSION & AUTO SLEEP
              </span>
              <ShieldCheck className="size-4 text-emerald-400" strokeWidth={1.75} />
            </div>
            <div className="my-4">
              <div className="tabular-nums text-3xl font-bold tracking-tight">
                {loadedIds.length}
                <span
                  className="ml-1.5 text-base font-normal"
                  style={{ color: 'var(--a-hero-dark-muted)' }}
                >
                  在线 · {sleepingCount} 已休眠
                </span>
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--a-hero-dark-muted)' }}>
                {sleepMinutes > 0
                  ? `闲置满 ${sleepMinutes} 分钟自动休眠释放内存${settings?.skipSleepWhenBusy ? '（下载/加载中跳过）' : ''}`
                  : '自动休眠已关闭，仅手动休眠'}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs">
                <Cpu className="size-3.5 text-indigo-400" />
                物理级 Cookie 隔离正常
              </span>
              <button
                type="button"
                onClick={() => void sleepNow()}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/20"
              >
                <Zap className="size-3" /> 立即休眠后台
              </button>
            </div>
          </div>

          <SpotlightCard
            onClick={onOpenGrid}
            className="flex cursor-pointer flex-col justify-between p-5 md:col-span-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--a-muted)]">同屏分屏监控墙</span>
              <Grid3x3 className="size-4 text-[var(--a-accent)]" strokeWidth={1.75} />
            </div>
            <div className="my-4">
              <div className="text-2xl font-bold tracking-tight">1×2 / 2×2 / 3×3</div>
              <p className="mt-1.5 text-xs text-[var(--a-muted)]">
                支持 2×2 自由下滑查看全部窗口，按分组一键只唤醒本组省内存
              </p>
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--a-accent)]">
              进入分屏监控墙 <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
            </div>
          </SpotlightCard>

          <SpotlightCard
            onClick={onOpenDownloads}
            className="flex cursor-pointer flex-col justify-between p-5 md:col-span-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--a-muted)]">自动分流下载归档</span>
              <FolderCheck className="size-4 text-emerald-500" strokeWidth={1.75} />
            </div>
            <div className="my-4">
              <div className="tabular-nums text-3xl font-bold tracking-tight">
                {downloads.length}
                <span className="ml-1.5 text-sm font-normal text-[var(--a-muted)]">条记录</span>
              </div>
              <p className="mt-1.5 text-xs text-[var(--a-muted)]">
                按「账号名 / 日期」自动存放
              </p>
            </div>
            <div className="inline-flex items-center gap-1 text-xs font-medium text-[var(--a-accent)]">
              打开归档中心 <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
            </div>
          </SpotlightCard>
        </div>

        {/* 分组筛选胶囊 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSelectGroup('all')}
              className="inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium transition-colors"
              style={{
                background: activeGroupId === 'all' ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                color: activeGroupId === 'all' ? 'var(--a-cta-fg)' : 'var(--a-muted)'
              }}
            >
              全部分组 ({accounts.length})
            </button>
            {groups.map((g) => {
              const cnt = accounts.filter((a) => a.groupId === g.id).length
              const active = activeGroupId === g.id
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onSelectGroup(g.id)}
                  className="inline-flex h-8 items-center gap-2 rounded-full px-3.5 text-xs font-medium transition-colors"
                  style={{
                    background: active ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                    color: active ? 'var(--a-cta-fg)' : 'var(--a-muted)'
                  }}
                >
                  <span className="size-2 rounded-full" style={{ background: g.color }} />
                  {g.name} ({cnt})
                </button>
              )
            })}
            <button
              type="button"
              onClick={onCreateGroup}
              className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-[var(--a-border-strong)] px-3 text-xs font-medium text-[var(--a-muted)] transition-colors hover:border-[var(--a-accent)] hover:text-[var(--a-accent)]"
            >
              <Plus className="size-3.5" /> 新建分组
            </button>
          </div>
          <span className="text-xs text-[var(--a-subtle)]">
            点击任意便利贴可直接修改备注与到期日期
          </span>
        </div>

        {/* 账号便利贴卡片矩阵 */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((acc) => {
            const st = states[acc.id]
            const loaded = !!st
            const detached = !!st?.detached
            const unread = st?.unreadEvents ?? 0
            const grp = acc.groupId ? groupMap[acc.groupId] : undefined
            const urlPreview = st?.url || acc.lastUrl || 'https://muse.ai/'
            const isAutoSlept = !loaded && autoSleptSet.has(acc.id)

            return (
              <SpotlightCard key={acc.id} className="flex flex-col justify-between p-4.5">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        <AccountAvatar
                          name={acc.name}
                          color={acc.color}
                          size="md"
                          className={!loaded ? 'opacity-45 saturate-50' : undefined}
                        />
                        {unread > 0 && (
                          <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow">
                            {unread}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold tracking-tight">
                          {acc.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[var(--a-muted)]">
                          {grp && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <span
                                className="size-1.5 rounded-full"
                                style={{ background: grp.color }}
                              />
                              {grp.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--a-surface-subtle)] px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        color: detached ? '#2563eb' : loaded ? '#059669' : 'var(--a-muted)'
                      }}
                    >
                      {detached ? '独立窗' : loaded ? '在线' : isAutoSlept ? '自动休眠' : '已休眠'}
                    </span>
                  </div>

                  {/* 彩色便利贴 */}
                  <div
                    onClick={() => onEditAccount(acc)}
                    className="cursor-pointer transition-opacity hover:opacity-85"
                    title="点击编辑便利贴与到期日"
                  >
                    <StickyNoteCard account={acc} theme={theme} />
                  </div>

                  {/* 到期徽章 + 额度标记 + 动静监控标签 */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ExpiryBadge expiresAt={acc.expiresAt} warnDays={warnDays} />
                    {acc.quotaLabel && (
                      <span className="rounded-full bg-[var(--a-surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--a-muted)]">
                        {acc.quotaLabel}
                      </span>
                    )}
                    {acc.watchActivity !== false && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--a-accent-soft)] px-2 py-0.5 text-[11px] text-[var(--a-accent)]">
                        <Bell className="size-2.5" /> 动静监控
                      </span>
                    )}
                  </div>
                </div>

                {/* 底部网址摘要与动作 */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--a-border)] pt-3">
                  <div className="min-w-0 truncate font-mono text-[10px] text-[var(--a-subtle)]">
                    {prettyUrl(urlPreview)}
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    {loaded && (
                      <button
                        type="button"
                        onClick={() => api.view.unload(acc.id)}
                        title="休眠释放内存"
                        className="flex size-7 items-center justify-center rounded-full border border-[var(--a-border)] text-[var(--a-muted)] hover:border-[var(--a-border-strong)]"
                      >
                        <Moon className="size-3.5" strokeWidth={1.75} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => (detached ? api.view.attach(acc.id) : api.view.detach(acc.id))}
                      title={detached ? '收回主舞台' : '剥离为独立小窗'}
                      className="flex size-7 items-center justify-center rounded-full border border-[var(--a-border)] text-[var(--a-muted)] hover:border-[var(--a-border-strong)]"
                    >
                      <PictureInPicture2 className="size-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEnterAccount(acc.id)}
                      className="apple-pill-cta h-7 px-3 text-[11px] font-medium"
                    >
                      进入 →
                    </button>
                  </div>
                </div>
              </SpotlightCard>
            )
          })}
        </div>
      </div>
    </div>
  )
}
