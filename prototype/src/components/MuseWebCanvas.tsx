import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BellOff,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Columns2,
  Cpu,
  Download,
  ExternalLink,
  Eye,
  Film,
  Focus,
  Folder,
  FolderCheck,
  Grid2x2,
  Grid3x3,
  Layers,
  Maximize2,
  Moon,
  PanelTopOpen,
  PictureInPicture2,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Upload,
  Zap
} from 'lucide-react'
import { useRef, useState, type MouseEvent } from 'react'
import { daysUntilExpiry, STICKY_STYLES } from '../mocks/museData'
import type {
  AccountGroup,
  AccountProfile,
  AppleThemeMode,
  DownloadRecord,
  GridDensity,
  LauncherSettings,
  MuseVideoItem
} from '../types/muse'

/** Magic UI 鼠标跟随径向微光卡片容器 */
export function SpotlightCard({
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
    ? { background: 'rgba(239, 68, 68, 0.14)', color: '#dc2626', border: '1px solid rgba(239,68,68,0.28)' }
    : isSoon
      ? { background: 'rgba(245, 158, 11, 0.14)', color: '#d97706', border: '1px solid rgba(245,158,11,0.3)' }
      : { background: 'var(--a-surface-subtle)', color: 'var(--a-muted)', border: '1px solid var(--a-border)' }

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
  account: AccountProfile
  theme: AppleThemeMode
  compact?: boolean
}) {
  if (account.stickyColor === 'none' || !account.stickyNote.trim()) return null
  const palette = STICKY_STYLES[account.stickyColor]
  const dark = theme === 'apple-dark'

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
      <div className="min-w-0 flex-1">
        <span className={compact ? 'line-clamp-1 font-medium' : 'leading-relaxed font-medium'}>
          {account.stickyNote}
        </span>
      </div>
    </div>
  )
}

/** V2 升级版 Bento 空间总览台（含到期预警横幅、分组筛选、彩色便利贴与休眠状态） */
export function BentoOverviewStage({
  theme,
  groups,
  accounts,
  downloads,
  settings,
  activeGroupId,
  onSelectGroup,
  onEnterAccount,
  onDetachAccount,
  onToggleSleep,
  onEditAccount,
  onOpenCreate,
  onOpenDownloads,
  onOpenGrid,
  onTriggerAutoSleepDemo
}: {
  theme: AppleThemeMode
  groups: AccountGroup[]
  accounts: AccountProfile[]
  downloads: DownloadRecord[]
  settings: LauncherSettings
  activeGroupId: string
  onSelectGroup: (groupId: string) => void
  onEnterAccount: (accountId: string) => void
  onDetachAccount: (accountId: string) => void
  onToggleSleep: (accountId: string) => void
  onEditAccount: (acc: AccountProfile) => void
  onOpenCreate: () => void
  onOpenDownloads: () => void
  onOpenGrid: () => void
  onTriggerAutoSleepDemo: () => void
}) {
  const activeCount = accounts.filter((a) => a.status !== 'sleeping').length
  const sleepingCount = accounts.filter((a) => a.status === 'sleeping').length
  const totalMemory = accounts.reduce((s, a) => s + a.memoryMB, 0)

  const expiringAccounts = accounts.filter((a) => {
    const d = daysUntilExpiry(a.expiresAt)
    return d !== null && d <= settings.expiryWarnDays
  })

  const filtered =
    activeGroupId === 'all' ? accounts : accounts.filter((a) => a.groupId === activeGroupId)

  const groupMap = Object.fromEntries(groups.map((g) => [g.id, g]))

  return (
    <div className="h-full overflow-y-auto px-7 py-8">
      <div className="mx-auto max-w-6xl space-y-7">
        {/* 顶部标题与动作胶囊 */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
            >
              <Sparkles className="size-3.5" strokeWidth={1.75} />
              Muse Studio V2 · 分组 · 便签 · 3×3 同屏监控
            </span>
            <h1 className="mt-3 text-2xl font-semibold tracking-tight sm:text-[28px]">
              掌控全部 {accounts.length} 个 Muse 创作空间
            </h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--a-muted)' }}>
              按分组井然归类，彩色便利贴与到期提醒一目了然，闲置自动休眠省电省内存。
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenGrid}
              className="inline-flex h-10 items-center gap-2 rounded-full border px-4 text-xs font-medium transition-colors"
              style={{ borderColor: 'var(--a-border-strong)', background: 'var(--a-surface)' }}
            >
              <Grid3x3 className="size-4" strokeWidth={1.75} />
              打开 3×3 监控墙
            </button>
            <button
              type="button"
              onClick={onOpenCreate}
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
            className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs"
            style={{
              background:
                theme === 'apple-dark' ? 'rgba(245, 158, 11, 0.11)' : '#fffbeb',
              borderColor:
                theme === 'apple-dark' ? 'rgba(245, 158, 11, 0.28)' : '#fde68a'
            }}
          >
            <div className="flex flex-wrap items-center gap-2">
              <AlertTriangle className="size-4 shrink-0 text-amber-500" strokeWidth={1.75} />
              <span className="font-semibold">
                {expiringAccounts.length} 个账号即将到期或已过期（预警阈值：提前{' '}
                {settings.expiryWarnDays} 天）：
              </span>
              {expiringAccounts.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => onEditAccount(acc)}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-medium transition-opacity hover:opacity-80"
                  style={{
                    background: 'var(--a-surface)',
                    borderColor: 'var(--a-border)'
                  }}
                >
                  <span className="size-2 rounded-full" style={{ background: acc.color }} />
                  {acc.name}
                  <ExpiryBadge expiresAt={acc.expiresAt} warnDays={settings.expiryWarnDays} compact />
                </button>
              ))}
            </div>
          </div>
        )}

        {/* 上层 Bento 核心指标网格 */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-12">
          <div
            className="flex flex-col justify-between rounded-[20px] p-5 md:col-span-5"
            style={{
              background: 'var(--a-hero-dark)',
              color: 'var(--a-hero-dark-fg)',
              border: '1px solid var(--a-border)'
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="text-[11px] font-semibold tracking-wider uppercase"
                style={{ color: 'var(--a-hero-dark-muted)' }}
              >
                AUTO SLEEP · 闲置自动休眠
              </span>
              <Moon className="size-4 text-indigo-400" strokeWidth={1.75} />
            </div>
            <div className="my-4">
              <div className="tabular-nums text-3xl font-bold tracking-tight">
                {activeCount}
                <span
                  className="ml-1.5 text-base font-normal"
                  style={{ color: 'var(--a-hero-dark-muted)' }}
                >
                  在线 · {sleepingCount} 已休眠
                </span>
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--a-hero-dark-muted)' }}>
                {settings.autoSleepMinutes > 0
                  ? `闲置满 ${settings.autoSleepMinutes} 分钟自动休眠释放内存${settings.skipSleepWhenBusy ? '（运行任务/下载时自动跳过）' : ''}`
                  : '自动休眠已关闭（仅手动休眠）'}
              </p>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="tabular-nums inline-flex items-center gap-1.5 text-xs">
                <Cpu className="size-3.5 text-emerald-400" />
                当前总内存 {totalMemory} MB
              </span>
              <button
                type="button"
                onClick={onTriggerAutoSleepDemo}
                className="inline-flex items-center gap-1 rounded-full bg-white/12 px-3 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/20"
              >
                <Zap className="size-3" /> 体验自动休眠
              </button>
            </div>
          </div>

          <SpotlightCard
            onClick={onOpenGrid}
            className="flex cursor-pointer flex-col justify-between p-5 md:col-span-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
                3×3 同屏网格监控墙
              </span>
              <Grid3x3 className="size-4" strokeWidth={1.75} style={{ color: 'var(--a-accent)' }} />
            </div>
            <div className="my-4">
              <div className="tabular-nums text-3xl font-bold tracking-tight">
                9
                <span className="ml-1.5 text-sm font-normal" style={{ color: 'var(--a-muted)' }}>
                  格同屏实时盯盘
                </span>
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--a-muted)' }}>
                支持按分组过滤，后台任务完成实时亮灯提醒
              </p>
            </div>
            <div
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--a-accent)' }}
            >
              进入 3×3 监控墙 <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
            </div>
          </SpotlightCard>

          <SpotlightCard
            onClick={onOpenDownloads}
            className="flex cursor-pointer flex-col justify-between p-5 md:col-span-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
                自动分流下载归档
              </span>
              <FolderCheck className="size-4 text-emerald-500" strokeWidth={1.75} />
            </div>
            <div className="my-4">
              <div className="tabular-nums text-3xl font-bold tracking-tight">
                {downloads.length}
                <span className="ml-1.5 text-sm font-normal" style={{ color: 'var(--a-muted)' }}>
                  份素材
                </span>
              </div>
              <p className="mt-1.5 text-xs" style={{ color: 'var(--a-muted)' }}>
                按「账号名 / 日期」自动存放
              </p>
            </div>
            <div
              className="inline-flex items-center gap-1 text-xs font-medium"
              style={{ color: 'var(--a-accent)' }}
            >
              打开归档中心 <ArrowUpRight className="size-3.5" strokeWidth={1.75} />
            </div>
          </SpotlightCard>
        </div>

        {/* 分组筛选胶囊条 */}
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
          </div>
          <span className="text-xs" style={{ color: 'var(--a-subtle)' }}>
            点击卡片右上角便利贴可直接修改备注与到期日
          </span>
        </div>

        {/* 下层 Bento 账号卡片矩阵（含分组标签、彩色便利贴、到期徽章、闲置倒计时） */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((acc) => {
            const grp = groupMap[acc.groupId]
            const remainSleep =
              settings.autoSleepMinutes > 0
                ? Math.max(0, settings.autoSleepMinutes - acc.idleMinutes)
                : null

            return (
              <SpotlightCard key={acc.id} className="flex flex-col justify-between p-4.5">
                <div className="space-y-3">
                  {/* 顶行：头像、名称、状态 */}
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="relative shrink-0">
                        <div
                          className="flex size-10 items-center justify-center rounded-2xl text-sm font-semibold text-white"
                          style={{
                            background: acc.color,
                            opacity: acc.status === 'sleeping' ? 0.45 : 1
                          }}
                        >
                          {Array.from(acc.name)[0]}
                        </div>
                        {acc.unreadEvents > 0 && (
                          <span className="absolute -top-1 -right-1 flex size-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow">
                            {acc.unreadEvents}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold tracking-tight">
                          {acc.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px]" style={{ color: 'var(--a-muted)' }}>
                          {grp && (
                            <span className="inline-flex items-center gap-1 truncate">
                              <span
                                className="size-1.5 rounded-full"
                                style={{ background: grp.color }}
                              />
                              {grp.name}
                            </span>
                          )}
                          <span>·</span>
                          <span>{acc.plan}</span>
                        </div>
                      </div>
                    </div>

                    <span
                      className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                      style={{
                        background: 'var(--a-surface-subtle)',
                        color:
                          acc.status === 'online'
                            ? '#059669'
                            : acc.status === 'detached'
                              ? '#2563eb'
                              : 'var(--a-muted)'
                      }}
                    >
                      {acc.status === 'online'
                        ? '在线'
                        : acc.status === 'detached'
                          ? '独立窗'
                          : acc.autoSlept
                            ? '自动休眠'
                            : '已休眠'}
                    </span>
                  </div>

                  {/* 彩色便利贴（点击可直接编辑便签与到期日） */}
                  <div
                    onClick={() => onEditAccount(acc)}
                    className="cursor-pointer transition-opacity hover:opacity-85"
                    title="点击编辑彩色便利贴与到期日期"
                  >
                    <StickyNoteCard account={acc} theme={theme} />
                  </div>

                  {/* 到期日 + 额度 + 休眠倒计时元信息 */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ExpiryBadge expiresAt={acc.expiresAt} warnDays={settings.expiryWarnDays} />
                    {acc.quotaLabel && (
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px]"
                        style={{ background: 'var(--a-surface-subtle)', color: 'var(--a-muted)' }}
                      >
                        {acc.quotaLabel}
                      </span>
                    )}
                    {acc.watchActivity && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px]"
                        style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                        title="已开启网页动静与任务完成提醒"
                      >
                        <Bell className="size-2.5" /> 动静监控
                      </span>
                    )}
                  </div>
                </div>

                {/* 底部状态条与胶囊动作 */}
                <div
                  className="mt-4 flex items-center justify-between gap-2 border-t pt-3"
                  style={{ borderColor: 'var(--a-border)' }}
                >
                  <div className="tabular-nums text-[11px]" style={{ color: 'var(--a-subtle)' }}>
                    {acc.status === 'sleeping'
                      ? '0 MB · Cookie 保留'
                      : remainSleep !== null && acc.idleMinutes >= 15
                        ? `${acc.memoryMB} MB · ${remainSleep}m 后休眠`
                        : `${acc.memoryMB} MB`}
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleSleep(acc.id)}
                      title={acc.status === 'sleeping' ? '唤醒' : '立即休眠省内存'}
                      className="flex size-7 items-center justify-center rounded-full border transition-colors"
                      style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
                    >
                      <Moon className="size-3.5" strokeWidth={1.75} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDetachAccount(acc.id)}
                      title={acc.status === 'detached' ? '收回主舞台' : '剥离为独立小窗'}
                      className="flex size-7 items-center justify-center rounded-full border transition-colors"
                      style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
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

/** 3×3 / 2×2 / 1×2 同屏监控墙（支持下滑查看全部窗口、楼层快跳翻页与分组深度联动） */
export function GridMonitorStage({
  theme,
  groups,
  accounts,
  settings,
  density,
  activeGroupId,
  groupSectionsEnabled,
  onToggleGroupSections,
  onChangeDensity,
  onSelectGroup,
  onEnterAccount,
  onToggleSleep,
  onToggleWatch,
  onDetachAccount,
  onWakeAll,
  onSleepIdle,
  onFocusGroupOnly,
  onToggleGroupWatch
}: {
  theme: AppleThemeMode
  groups: AccountGroup[]
  accounts: AccountProfile[]
  settings: LauncherSettings
  density: GridDensity
  activeGroupId: string
  groupSectionsEnabled: boolean
  onToggleGroupSections: () => void
  onChangeDensity: (d: GridDensity) => void
  onSelectGroup: (groupId: string) => void
  onEnterAccount: (id: string) => void
  onToggleSleep: (id: string) => void
  onToggleWatch: (id: string) => void
  onDetachAccount: (id: string) => void
  onWakeAll: () => void
  onSleepIdle: () => void
  onFocusGroupOnly: (groupId: string) => void
  onToggleGroupWatch: (groupId: string) => void
}) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [currentPage, setCurrentPage] = useState(0)

  const filtered =
    activeGroupId === 'all' ? accounts : accounts.filter((a) => a.groupId === activeGroupId)
  const totalMemory = filtered.reduce((s, a) => s + a.memoryMB, 0)
  const activeGroup = groups.find((g) => g.id === activeGroupId)
  const activeGroupAllWatched =
    filtered.length > 0 && filtered.every((a) => a.watchActivity)

  // 每屏展示窗口数（用于电梯楼层翻页提示与一键滚屏）
  const perPage = density === '1x2' ? 2 : density === '2x2' ? 4 : 9
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage))
  const safePage = Math.min(currentPage, totalPages - 1)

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
    const el = scrollRef.current
    if (!el || totalPages <= 1) return
    const maxScroll = el.scrollHeight - el.clientHeight
    if (maxScroll <= 10) return
    const idx = Math.round((el.scrollTop / maxScroll) * (totalPages - 1))
    if (idx !== currentPage) setCurrentPage(idx)
  }

  const gridClass =
    density === '1x2'
      ? 'grid-cols-1 md:grid-cols-2'
      : density === '2x2'
        ? 'grid-cols-1 md:grid-cols-2'
        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3'

  const cellHeightClass =
    density === '1x2' ? 'h-[430px]' : density === '2x2' ? 'h-[310px]' : 'h-[230px]'

  const renderTile = (acc: AccountProfile) => {
    const isSleeping = acc.status === 'sleeping'
    const hasUnread = acc.unreadEvents > 0
    return (
      <div
        key={acc.id}
        className={`apple-card flex flex-col overflow-hidden ${cellHeightClass}`}
        style={{
          borderColor: hasUnread ? 'var(--a-accent)' : 'var(--a-border)',
          boxShadow: hasUnread ? '0 0 0 1px var(--a-accent), var(--a-shadow-card)' : undefined
        }}
      >
        {/* 宫格精简顶栏 */}
        <div
          className="flex shrink-0 items-center justify-between gap-2 border-b px-3 py-2"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <div className="flex min-w-0 items-center gap-2">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: isSleeping ? 'var(--a-subtle)' : acc.color }}
            />
            <span className="truncate text-xs font-semibold tracking-tight">{acc.name}</span>
            {hasUnread && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-500">
                <span className="size-1.5 animate-ping rounded-full bg-indigo-500" />
                新动静
              </span>
            )}
            <ExpiryBadge expiresAt={acc.expiresAt} warnDays={settings.expiryWarnDays} compact />
          </div>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={() => onToggleWatch(acc.id)}
              title={acc.watchActivity ? '已开启网页动静提醒（点击关闭）' : '点击开启网页动静提醒'}
              className="rounded-full p-1 transition-colors"
              style={{ color: acc.watchActivity ? 'var(--a-accent)' : 'var(--a-subtle)' }}
            >
              {acc.watchActivity ? <Bell className="size-3" /> : <BellOff className="size-3" />}
            </button>
            <button
              type="button"
              onClick={() => onToggleSleep(acc.id)}
              title={isSleeping ? '唤醒' : '休眠释放内存'}
              className="rounded-full p-1"
              style={{ color: 'var(--a-muted)' }}
            >
              <Moon className="size-3" />
            </button>
            <button
              type="button"
              onClick={() => onDetachAccount(acc.id)}
              title="独立窗口打开"
              className="rounded-full p-1"
              style={{ color: 'var(--a-muted)' }}
            >
              <PictureInPicture2 className="size-3" />
            </button>
            <button
              type="button"
              onClick={() => onEnterAccount(acc.id)}
              title="全屏进入该账号专注舞台"
              className="rounded-full p-1"
              style={{ color: 'var(--a-muted)' }}
            >
              <Maximize2 className="size-3" />
            </button>
          </div>
        </div>

        {/* 宫格内嵌画面模拟区 */}
        <div className="flex min-h-0 flex-1 flex-col justify-between p-3">
          {isSleeping ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <Moon className="size-5" strokeWidth={1.5} style={{ color: 'var(--a-subtle)' }} />
              <div className="text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
                {acc.autoSlept ? '闲置已自动休眠（0 MB）' : '已手动休眠（0 MB）'}
              </div>
              <button
                type="button"
                onClick={() => onToggleSleep(acc.id)}
                className="rounded-full border px-3 py-1 text-[11px] font-medium"
                style={{ borderColor: 'var(--a-border-strong)' }}
              >
                点击唤醒
              </button>
            </div>
          ) : (
            <>
              <div
                onClick={() => onEnterAccount(acc.id)}
                className="flex flex-1 cursor-pointer flex-col justify-between rounded-xl border p-3 transition-colors"
                style={{
                  background: 'var(--a-surface-subtle)',
                  borderColor: 'var(--a-border)'
                }}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="truncate font-mono" style={{ color: 'var(--a-muted)' }}>
                    muse.ai/{acc.currentPath}
                  </span>
                  <span
                    className="tabular-nums shrink-0 font-mono text-[10px]"
                    style={{ color: 'var(--a-subtle)' }}
                  >
                    {acc.memoryMB} MB
                  </span>
                </div>

                <div className="my-2 space-y-1">
                  <div className="truncate text-xs font-semibold">{acc.liveStatusText}</div>
                  {acc.videos[0] && (
                    <div
                      className="flex items-center justify-between gap-2 text-[11px]"
                      style={{ color: 'var(--a-muted)' }}
                    >
                      <span className="truncate">{acc.videos[0].title}</span>
                      {density !== '3x3' && (
                        <span className="tabular-nums shrink-0 font-mono text-[10px]">
                          {acc.videos[0].duration} · {acc.videos[0].resolution}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className="flex items-center justify-between text-[10px]"
                  style={{ color: 'var(--a-subtle)' }}
                >
                  <span className="truncate">{acc.email}</span>
                  <span className="shrink-0">点击进入专注舞台 →</span>
                </div>
              </div>

              {/* 底部彩色便利贴 */}
              {acc.stickyColor !== 'none' && acc.stickyNote && (
                <div className="mt-2">
                  <StickyNoteCard account={acc} theme={theme} compact />
                </div>
              )}
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-full flex-col overflow-hidden" style={{ background: 'var(--a-backdrop)' }}>
      {/* 监控墙顶部控制条（分组切换 + 组级总开关 + 电梯楼层翻页 + 1×2/2×2/3×3 密度） */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-2.5"
        style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              onSelectGroup('all')
              setCurrentPage(0)
            }}
            className="h-7 rounded-full px-3 text-[11px] font-medium transition-colors"
            style={{
              background: activeGroupId === 'all' ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
              color: activeGroupId === 'all' ? 'var(--a-cta-fg)' : 'var(--a-muted)'
            }}
          >
            全部分组 ({accounts.length})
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
                className="inline-flex h-7 items-center gap-1.5 rounded-full px-3 text-[11px] font-medium transition-colors"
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
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* 教室门口总开关：选中具体分组时显示组级专属批量动作 */}
          {activeGroup ? (
            <>
              <button
                type="button"
                onClick={() => onFocusGroupOnly(activeGroup.id)}
                className="inline-flex h-7 items-center gap-1 rounded-full px-3 text-[11px] font-semibold transition-opacity hover:opacity-85"
                style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                title="一键只唤醒当前组，其余组全部休眠省内存"
              >
                <Focus className="size-3" /> 仅唤醒本组 · 休眠他组
              </button>
              <button
                type="button"
                onClick={() => onToggleGroupWatch(activeGroup.id)}
                className="inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                {activeGroupAllWatched ? (
                  <>
                    <BellOff className="size-3" /> 本组静音
                  </>
                ) : (
                  <>
                    <Bell className="size-3" /> 本组全开提醒
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={onToggleGroupSections}
                className="inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium"
                style={{
                  borderColor: groupSectionsEnabled ? 'var(--a-accent)' : 'var(--a-border)',
                  color: groupSectionsEnabled ? 'var(--a-accent)' : 'var(--a-muted)'
                }}
                title="全部分组模式下是否按组展示彩色分区横幅"
              >
                <Layers className="size-3" />
                {groupSectionsEnabled ? '按分组分区: 开' : '按分组分区: 关'}
              </button>
              <button
                type="button"
                onClick={onSleepIdle}
                className="inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                <Moon className="size-3" /> 休眠闲置
              </button>
              <button
                type="button"
                onClick={onWakeAll}
                className="inline-flex h-7 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                <Zap className="size-3" /> 全部唤醒
              </button>
            </>
          )}

          {/* 1×2 / 2×2 / 3×3 网格密度切换（每个分组独立记忆） */}
          <div
            className="flex h-7 items-center rounded-full p-0.5 text-[11px]"
            style={{ background: 'var(--a-surface-subtle)' }}
          >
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
                onClick={() => {
                  onChangeDensity(d)
                  setCurrentPage(0)
                }}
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

      {/* 电梯楼层翻页与下滑提示条（当窗口超过一屏时自动出现，防止与网页内滚轮打架） */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-4 py-1.5 text-[11px]"
        style={{ background: 'var(--a-backdrop)', borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
      >
        <div className="tabular-nums flex items-center gap-2">
          <span>
            当前展示 <strong style={{ color: 'var(--a-text)' }}>{filtered.length}</strong> 个窗口（
            {density} 网格 · 已记忆「{activeGroup ? activeGroup.name : '全部分组'}」布局）
          </span>
          <span>·</span>
          <span>合计占用 {totalMemory} MB</span>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center gap-1">
            <span className="mr-1 hidden sm:inline" style={{ color: 'var(--a-subtle)' }}>
              可自由下滑或点楼层翻页：
            </span>
            <button
              type="button"
              disabled={safePage === 0}
              onClick={() => jumpToPage(safePage - 1)}
              className="flex size-6 items-center justify-center rounded-full border disabled:opacity-30"
              style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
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
                  className="tabular-nums h-6 rounded-full border px-2.5 text-[10px] font-medium transition-all"
                  style={{
                    background: active ? 'var(--a-cta)' : 'var(--a-surface)',
                    color: active ? 'var(--a-cta-fg)' : 'var(--a-muted)',
                    borderColor: active ? 'var(--a-cta)' : 'var(--a-border)'
                  }}
                >
                  第{i + 1}屏 ({start === end ? start : `${start}-${end}`})
                </button>
              )
            })}
            <button
              type="button"
              disabled={safePage >= totalPages - 1}
              onClick={() => jumpToPage(safePage + 1)}
              className="flex size-6 items-center justify-center rounded-full border disabled:opacity-30"
              style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
              title="下一屏"
            >
              <ChevronDown className="size-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 可自由下滑的主监控画布（支持“按分组分区横幅”与“连续平铺”两种模式） */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto p-3.5"
      >
        {activeGroupId === 'all' && groupSectionsEnabled ? (
          <div className="space-y-6 pb-8">
            {groups.map((grp) => {
              const list = accounts.filter((a) => a.groupId === grp.id)
              if (list.length === 0) return null
              const onlineCnt = list.filter((a) => a.status !== 'sleeping').length
              const grpMem = list.reduce((s, a) => s + a.memoryMB, 0)
              return (
                <section key={grp.id} className="space-y-2.5">
                  {/* 超市货架式彩色分组分区横幅 */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2"
                    style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="size-2.5 rounded-full" style={{ background: grp.color }} />
                      <span className="text-xs font-semibold tracking-tight">{grp.name}</span>
                      <span
                        className="tabular-nums rounded-full px-2 py-0.5 text-[10px]"
                        style={{ background: 'var(--a-surface-subtle)', color: 'var(--a-muted)' }}
                      >
                        {onlineCnt}/{list.length} 在线 · {grpMem} MB
                      </span>
                      <span className="hidden text-[11px] sm:inline" style={{ color: 'var(--a-subtle)' }}>
                        {grp.description}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onFocusGroupOnly(grp.id)}
                        className="inline-flex h-6 items-center gap-1 rounded-full px-2.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                        style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                      >
                        <Focus className="size-3" /> 只看本组并休眠他组
                      </button>
                      <button
                        type="button"
                        onClick={() => onSelectGroup(grp.id)}
                        className="inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-[11px] font-medium"
                        style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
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
          <div className={`grid gap-2.5 pb-8 ${gridClass}`}>{filtered.map(renderTile)}</div>
        )}
      </div>
    </div>
  )
}

interface SingleCanvasProps {
  theme: AppleThemeMode
  account: AccountProfile
  settings: LauncherSettings
  onNavigatePath: (accountId: string, path: string) => void
  onTriggerDownload: (account: AccountProfile, video: MuseVideoItem) => void
  onWakeUp: (accountId: string) => void
  onAttachBack: (accountId: string) => void
  onFocusDetached: () => void
  onEditAccount: (acc: AccountProfile) => void
}

/** 单账号专注舞台（带顶部彩色便利贴门牌条与到期徽章） */
export function MuseAccountStage({
  theme,
  account,
  settings,
  onNavigatePath,
  onTriggerDownload,
  onWakeUp,
  onAttachBack,
  onFocusDetached,
  onEditAccount
}: SingleCanvasProps) {
  const [query, setQuery] = useState('')
  const [playingId, setPlayingId] = useState<string | null>(null)

  if (account.status === 'sleeping') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div
          className="flex size-14 items-center justify-center rounded-2xl"
          style={{ background: 'var(--a-surface-subtle)' }}
        >
          <Moon className="size-6" strokeWidth={1.75} style={{ color: 'var(--a-muted)' }} />
        </div>
        <div>
          <div className="text-base font-semibold tracking-tight">
            「{account.name}」{account.autoSlept ? '因闲置已自动休眠' : '正在休眠中'}
          </div>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed" style={{ color: 'var(--a-muted)' }}>
            已释放渲染进程内存（当前 0 MB），分区 <span className="font-mono">{account.partitionId}</span>{' '}
            的登录态 Cookie 已安全保存。
          </p>
        </div>
        <button
          type="button"
          onClick={() => onWakeUp(account.id)}
          className="apple-pill-cta mt-1 inline-flex h-9 items-center gap-2 px-5 text-xs font-medium"
        >
          立即唤醒空间
        </button>
      </div>
    )
  }

  if (account.status === 'detached') {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
        <div
          className="flex size-14 items-center justify-center rounded-2xl text-lg font-semibold text-white shadow-sm"
          style={{ background: account.color }}
        >
          {Array.from(account.name)[0]}
        </div>
        <div>
          <div className="text-base font-semibold tracking-tight">
            「{account.name}」已在独立窗口运行
          </div>
          <p className="mt-1.5 text-xs" style={{ color: 'var(--a-muted)' }}>
            跨屏并排运行中，共享同一持久化会话，无需重复加载。
          </p>
        </div>
        <div className="mt-1 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onFocusDetached}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-medium"
            style={{ borderColor: 'var(--a-border-strong)' }}
          >
            <ExternalLink className="size-3.5" strokeWidth={1.75} />
            定位独立小窗
          </button>
          <button
            type="button"
            onClick={() => onAttachBack(account.id)}
            className="apple-pill-cta inline-flex h-9 items-center gap-1.5 px-4 text-xs font-medium"
          >
            <PanelTopOpen className="size-3.5" strokeWidth={1.75} />
            收回到主舞台
          </button>
        </div>
      </div>
    )
  }

  const folders = Array.from(new Set(account.videos.map((v) => v.folder)))
  const filteredVideos = account.videos.filter((v) => {
    const matchFolder = !account.currentPath || v.folder === account.currentPath
    const matchQuery = !query.trim() || v.title.toLowerCase().includes(query.toLowerCase())
    return matchFolder && matchQuery
  })

  return (
    <div className="flex h-full flex-col overflow-hidden">
      {/* 门牌便签与身份状态条 */}
      <div
        className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b px-6 py-2.5"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="size-2.5 shrink-0 rounded-full" style={{ background: account.color }} />
          <span className="text-xs font-semibold tracking-tight">muse.ai</span>
          <span className="text-xs" style={{ color: 'var(--a-subtle)' }}>
            /
          </span>
          <button
            type="button"
            onClick={() => onNavigatePath(account.id, '')}
            className="text-xs font-medium hover:underline"
            style={{ color: account.currentPath ? 'var(--a-muted)' : 'var(--a-text)' }}
          >
            媒体资产库
          </button>
          {account.currentPath && (
            <>
              <span className="text-xs" style={{ color: 'var(--a-subtle)' }}>
                /
              </span>
              <span className="truncate font-mono text-xs">{account.currentPath}</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ExpiryBadge expiresAt={account.expiresAt} warnDays={settings.expiryWarnDays} />
          <span
            className="hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-flex"
            style={{ background: 'var(--a-surface-subtle)', color: 'var(--a-muted)' }}
          >
            <ShieldCheck className="size-3.5 text-emerald-500" strokeWidth={1.75} />
            {account.email}
          </span>
        </div>
      </div>

      {/* 贴在舞台顶部的彩色便利贴条（点一下即可改） */}
      {account.stickyColor !== 'none' && account.stickyNote && (
        <div
          onClick={() => onEditAccount(account)}
          className="cursor-pointer border-b px-6 py-2 transition-opacity hover:opacity-85"
          style={{ borderColor: 'var(--a-border)' }}
          title="点击修改便利贴与到期提醒"
        >
          <StickyNoteCard account={account} theme={theme} compact />
        </div>
      )}

      {/* muse.ai 工作区主体 */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => onNavigatePath(account.id, '')}
                className="inline-flex h-8 items-center rounded-full px-3.5 text-xs font-medium transition-colors"
                style={{
                  background: !account.currentPath ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                  color: !account.currentPath ? 'var(--a-cta-fg)' : 'var(--a-muted)'
                }}
              >
                全部视频 ({account.videos.length})
              </button>
              {folders.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => onNavigatePath(account.id, f)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-colors"
                  style={{
                    background:
                      account.currentPath === f ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                    color: account.currentPath === f ? 'var(--a-cta-fg)' : 'var(--a-muted)'
                  }}
                >
                  <Folder className="size-3.5" strokeWidth={1.75} />
                  {f.split('/').pop()}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div
                className="flex h-8 w-52 items-center gap-2 rounded-full border px-3.5"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              >
                <Search className="size-3.5 shrink-0" style={{ color: 'var(--a-subtle)' }} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="AI 画面与台词搜索…"
                  className="w-full bg-transparent text-xs outline-none"
                />
              </div>
              <span
                className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                <Upload className="size-3.5" strokeWidth={1.75} />
                上传视频
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {filteredVideos.map((video) => {
              const isPlaying = playingId === video.id
              return (
                <SpotlightCard key={video.id} className="px-5 py-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex min-w-0 items-center gap-4">
                      <button
                        type="button"
                        onClick={() => setPlayingId(isPlaying ? null : video.id)}
                        className="flex size-11 shrink-0 items-center justify-center rounded-2xl transition-all"
                        style={{
                          background: isPlaying ? 'var(--a-cta)' : 'var(--a-surface-subtle)',
                          color: isPlaying ? 'var(--a-cta-fg)' : 'var(--a-text)'
                        }}
                      >
                        {isPlaying ? (
                          <Film className="size-4 animate-pulse" strokeWidth={1.75} />
                        ) : (
                          <Play className="size-4" strokeWidth={1.75} />
                        )}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold tracking-tight">
                            {video.title}
                          </span>
                          {video.aiIndexed && (
                            <span
                              className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium"
                              style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                            >
                              <Sparkles className="size-3" /> AI 索引
                            </span>
                          )}
                        </div>
                        <div
                          className="tabular-nums mt-1 flex flex-wrap items-center gap-2.5 text-xs"
                          style={{ color: 'var(--a-muted)' }}
                        >
                          <span className="font-mono">{video.duration}</span>
                          <span>·</span>
                          <span>{video.resolution}</span>
                          <span>·</span>
                          <span>{video.size}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="size-3.5" /> {video.views.toLocaleString()} 次观看
                          </span>
                          <span>·</span>
                          <span>{video.updatedAt}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onTriggerDownload(account, video)}
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:opacity-80"
                      style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
                    >
                      <Download className="size-3.5" strokeWidth={1.75} />
                      分流下载
                    </button>
                  </div>
                </SpotlightCard>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}

/** 首次使用的空状态引导页 */
export function PrototypeEmptyState({ onCreate }: { onCreate: () => void }) {
  const highlights = [
    { icon: Grid3x3, title: '3×3 同屏监控墙', desc: '最多 9 个账号同时盯盘，任务进度一目了然。' },
    { icon: Layers, title: '分组与彩色便利贴', desc: '贴上彩色便签与会员到期日，临期自动预警。' },
    { icon: Moon, title: '闲置自动休眠省电', desc: '无人操作的房间自动关灯省内存，Cookie 不丢。' }
  ]
  return (
    <div className="flex h-full items-center justify-center overflow-y-auto px-8 py-12">
      <div className="max-w-2xl text-center">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
          style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
        >
          <Sparkles className="size-3.5" strokeWidth={1.75} />
          Muse Studio V2
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">优雅管理你的每一个 Muse 创作空间</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed" style={{ color: 'var(--a-muted)' }}>
          创建第一个账号，或者直接导入已有配置文件“一键搬家”。
        </p>
        <button
          type="button"
          onClick={onCreate}
          className="apple-pill-cta mt-7 inline-flex h-11 items-center gap-2 px-7 text-sm font-medium shadow-xs"
        >
          <Plus className="size-4" strokeWidth={1.75} />
          创建第一个 Muse 空间
        </button>
        <div className="mt-12 grid grid-cols-1 gap-4 text-left sm:grid-cols-3">
          {highlights.map((item) => (
            <SpotlightCard key={item.title} className="p-5">
              <div
                className="flex size-9 items-center justify-center rounded-xl"
                style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
              >
                <item.icon className="size-4" strokeWidth={1.75} />
              </div>
              <div className="mt-3.5 text-sm font-semibold tracking-tight">{item.title}</div>
              <div className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--a-muted)' }}>
                {item.desc}
              </div>
            </SpotlightCard>
          ))}
        </div>
      </div>
    </div>
  )
}
