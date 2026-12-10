import {
  ArrowLeft,
  ArrowRight,
  Bell,
  ChevronDown,
  ChevronRight,
  Download,
  Edit3,
  FileJson,
  Grid3x3,
  Home,
  LayoutDashboard,
  Lock,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  PanelTopOpen,
  PictureInPicture2,
  Plus,
  RotateCw,
  Search,
  Settings,
  SlidersHorizontal,
  Square,
  Sun,
  Trash2,
  X,
  Zap
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  AccountFormModal,
  ActivityDrawer,
  CommandPaletteModal,
  DeleteConfirmModal,
  DownloadsDrawer,
  ImportExportModal,
  SettingsModal
} from './components/Modals'
import {
  BentoOverviewStage,
  GridMonitorStage,
  MuseAccountStage,
  PrototypeEmptyState
} from './components/MuseWebCanvas'
import {
  daysUntilExpiry,
  INITIAL_ACCOUNTS,
  INITIAL_DOWNLOADS,
  INITIAL_GROUPS,
  INITIAL_NOTIFICATIONS,
  INITIAL_SETTINGS,
  PRESET_COLORS,
  STICKY_STYLES
} from './mocks/museData'
import type {
  AccountGroup,
  AccountProfile,
  ActivityNotification,
  AppleThemeMode,
  DownloadRecord,
  ExportBundle,
  GridDensity,
  LauncherSettings,
  MuseVideoItem,
  StickyColor,
  ViewLayoutMode
} from './types/muse'

export default function App() {
  const [theme, setTheme] = useState<AppleThemeMode>('apple-light')
  const [groups, setGroups] = useState<AccountGroup[]>(INITIAL_GROUPS)
  const [accounts, setAccounts] = useState<AccountProfile[]>(INITIAL_ACCOUNTS)
  const [activeId, setActiveId] = useState<string>(INITIAL_ACCOUNTS[0].id)
  const [activeGroupId, setActiveGroupId] = useState<string>('all')
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})
  /** V2 原型默认进入同屏监控墙，每个分组独立记忆最舒服的网格密度 */
  const [layoutMode, setLayoutMode] = useState<ViewLayoutMode>('grid')
  const [groupGridPrefs, setGroupGridPrefs] = useState<Record<string, GridDensity>>({
    all: '2x2'
  })
  const [groupSectionsEnabled, setGroupSectionsEnabled] = useState(true)
  const [collapsed, setCollapsed] = useState(false)

  const [downloads, setDownloads] = useState<DownloadRecord[]>(INITIAL_DOWNLOADS)
  const [notifications, setNotifications] = useState<ActivityNotification[]>(INITIAL_NOTIFICATIONS)
  const [settings, setSettings] = useState<LauncherSettings>(INITIAL_SETTINGS)

  // 弹窗与抽屉
  const [formState, setFormState] = useState<{ open: boolean; editing?: AccountProfile }>({
    open: false
  })
  const [deletingAcc, setDeletingAcc] = useState<AccountProfile | undefined>()
  const [cmdOpen, setCmdOpen] = useState(false)
  const [downloadsOpen, setDownloadsOpen] = useState(false)
  const [activityOpen, setActivityOpen] = useState(false)
  const [importExportOpen, setImportExportOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)

  // 原型体验辅助
  const [inspectorOpen, setInspectorOpen] = useState(true)
  const [forceEmpty, setForceEmpty] = useState(false)
  const [showFloatingDetached, setShowFloatingDetached] = useState(false)
  const [toast, setToast] = useState<{ msg: string; actionLabel?: string; onAction?: () => void } | null>(
    null
  )

  const notify = (msg: string, actionLabel?: string, onAction?: () => void): void => {
    setToast({ msg, actionLabel, onAction })
  }

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3600)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    document.documentElement.setAttribute('data-apple-theme', theme)
  }, [theme])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent): void => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdOpen((v) => !v)
      } else if ((e.ctrlKey || e.metaKey) && /^[1-9]$/.test(e.key)) {
        const target = accounts[Number(e.key) - 1]
        if (target) {
          e.preventDefault()
          enterAccount(target.id)
        }
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [accounts])

  const visibleAccounts = useMemo(
    () => (forceEmpty ? [] : accounts),
    [forceEmpty, accounts]
  )
  /** 按当前分组记忆的分屏密度，未记忆时按账号数量智能推荐（<=2 用 1x2，<=4 用 2x2，>=5 用 3x3） */
  const gridDensity: GridDensity = useMemo(() => {
    const saved = groupGridPrefs[activeGroupId]
    if (saved) return saved
    const cnt =
      activeGroupId === 'all'
        ? visibleAccounts.length
        : visibleAccounts.filter((a) => a.groupId === activeGroupId).length
    if (cnt <= 2) return '1x2'
    if (cnt <= 4) return '2x2'
    return '3x3'
  }, [groupGridPrefs, activeGroupId, visibleAccounts])

  const setGridDensity = (d: GridDensity): void => {
    setGroupGridPrefs((prev) => ({ ...prev, [activeGroupId]: d }))
  }

  /** 一键只唤醒本组账号，并自动休眠其他组的在线账号释放内存 */
  const focusGroupOnly = (groupId: string): void => {
    const grp = groups.find((g) => g.id === groupId)
    let freedMB = 0
    let sleptOthers = 0
    let wokeSelf = 0
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.groupId === groupId) {
          if (a.status === 'sleeping') {
            wokeSelf++
            return {
              ...a,
              status: 'online',
              autoSlept: false,
              idleMinutes: 0,
              memoryMB: 178,
              liveStatusText: '已按分组唤醒 · 会话就绪'
            }
          }
          return a
        }
        if (a.status === 'online') {
          freedMB += a.memoryMB
          sleptOthers++
          return {
            ...a,
            status: 'sleeping',
            autoSlept: true,
            memoryMB: 0,
            liveStatusText: `切组自动休眠 · 释放 ${a.memoryMB} MB`
          }
        }
        return a
      })
    )
    setActiveGroupId(groupId)
    setLayoutMode('grid')
    notify(
      `已聚焦「${grp?.name ?? '当前分组'}」：唤醒 ${wokeSelf} 个本组号，休眠 ${sleptOthers} 个他组号（释放 ${freedMB} MB）`
    )
  }

  /** 本组批量开启或静音网页动静提醒 */
  const toggleGroupWatch = (groupId: string): void => {
    const grp = groups.find((g) => g.id === groupId)
    const list = accounts.filter((a) => a.groupId === groupId)
    const turnOn = !list.every((a) => a.watchActivity)
    setAccounts((prev) =>
      prev.map((a) => (a.groupId === groupId ? { ...a, watchActivity: turnOn } : a))
    )
    notify(
      turnOn
        ? `已开启「${grp?.name}」全组 ${list.length} 个账号的动静提醒`
        : `已将「${grp?.name}」全组静音`
    )
  }
  const activeAccount = visibleAccounts.find((a) => a.id === activeId) ?? visibleAccounts[0]
  const detachedAccount = visibleAccounts.find((a) => a.status === 'detached')
  const unreadNotifCount = notifications.filter((n) => !n.read).length
  const activeDownloadsCount = downloads.filter((d) => d.status === 'downloading').length

  const enterAccount = (id: string): void => {
    setForceEmpty(false)
    setActiveId(id)
    setLayoutMode('single')
    // 切入账号时重置闲置计时并清除该账号未读动静红点
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === id
          ? {
              ...a,
              unreadEvents: 0,
              idleMinutes: 0,
              autoSlept: false,
              status: a.status === 'sleeping' ? 'online' : a.status,
              memoryMB: a.status === 'sleeping' ? 182 : a.memoryMB
            }
          : a
      )
    )
    setNotifications((prev) => prev.map((n) => (n.accountId === id ? { ...n, read: true } : n)))
  }

  const navigatePath = (accountId: string, nextPath: string): void => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== accountId || a.currentPath === nextPath) return a
        const nextHistory = [...a.history.slice(0, a.historyIndex + 1), nextPath]
        return {
          ...a,
          currentPath: nextPath,
          history: nextHistory,
          historyIndex: nextHistory.length - 1,
          idleMinutes: 0
        }
      })
    )
  }

  const stepHistory = (accountId: string, delta: -1 | 1): void => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== accountId) return a
        const idx = a.historyIndex + delta
        if (idx < 0 || idx >= a.history.length) return a
        return { ...a, historyIndex: idx, currentPath: a.history[idx], idleMinutes: 0 }
      })
    )
  }

  const reloadAccount = (accountId: string): void => {
    setAccounts((prev) => prev.map((a) => (a.id === accountId ? { ...a, status: 'loading' } : a)))
    setTimeout(() => {
      setAccounts((prev) =>
        prev.map((a) =>
          a.id === accountId
            ? { ...a, status: a.status === 'loading' ? 'online' : a.status, memoryMB: a.memoryMB || 184 }
            : a
        )
      )
      notify('已刷新当前空间会话')
    }, 450)
  }

  const toggleDetach = (accountId: string): void => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== accountId) return a
        const next = a.status === 'detached' ? 'online' : 'detached'
        notify(
          next === 'detached'
            ? `「${a.name}」已剥离为独立窗口（会话不断开）`
            : `「${a.name}」已收回到主舞台`
        )
        setShowFloatingDetached(next === 'detached')
        return { ...a, status: next, memoryMB: a.memoryMB || 176 }
      })
    )
  }

  const toggleSleep = (accountId: string): void => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== accountId) return a
        const sleeping = a.status !== 'sleeping'
        notify(
          sleeping
            ? `已休眠「${a.name}」，释放 ${a.memoryMB} MB 内存（登录态保留）`
            : `已唤醒「${a.name}」`
        )
        return {
          ...a,
          status: sleeping ? 'sleeping' : 'online',
          autoSlept: false,
          idleMinutes: sleeping ? a.idleMinutes : 0,
          memoryMB: sleeping ? 0 : 180
        }
      })
    )
  }

  const toggleWatch = (accountId: string): void => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== accountId) return a
        const next = !a.watchActivity
        notify(next ? `已为「${a.name}」开启任务/动静提醒` : `已关闭「${a.name}」的动静提醒`)
        return { ...a, watchActivity: next }
      })
    )
  }

  /** V2 体验：模拟闲置满阈值触发自动休眠 */
  const triggerAutoSleepDemo = (): void => {
    let freedMB = 0
    let sleptCount = 0
    const threshold = settings.autoSleepMinutes || 30
    setAccounts((prev) =>
      prev.map((a) => {
        // 跳过当前正在看的主账号（处于单页模式时）、已休眠的账号、以及有活跃下载的账号
        const isCurrentFocused = layoutMode === 'single' && a.id === activeAccount?.id
        const isDownloading = downloads.some(
          (d) => d.accountId === a.id && d.status === 'downloading'
        )
        if (a.status !== 'online' || isCurrentFocused) return a
        if (settings.skipSleepWhenBusy && isDownloading) return a
        const nextIdle = a.idleMinutes + 15
        if (nextIdle >= threshold) {
          freedMB += a.memoryMB
          sleptCount++
          return {
            ...a,
            status: 'sleeping',
            autoSlept: true,
            idleMinutes: nextIdle,
            memoryMB: 0,
            liveStatusText: `已自动休眠 · 释放 ${a.memoryMB} MB`
          }
        }
        return { ...a, idleMinutes: nextIdle }
      })
    )
    if (sleptCount > 0) {
      notify(`闲置感应生效：已自动休眠 ${sleptCount} 个久未操作账号，释放 ${freedMB} MB 内存`)
    } else {
      notify('已快进 15 分钟闲置计时（正在下载的账号受保护未休眠，再点一次将触发休眠）')
    }
  }

  const wakeAllAccounts = (): void => {
    setAccounts((prev) =>
      prev.map((a) =>
        a.status === 'sleeping'
          ? {
              ...a,
              status: 'online',
              autoSlept: false,
              idleMinutes: 0,
              memoryMB: 175,
              liveStatusText: '已唤醒 · 会话恢复正常'
            }
          : a
      )
    )
    notify('已唤醒全部休眠账号')
  }

  /** V2 体验：模拟后台某个已开启监控的账号任务完成 / 网页标题变化 */
  const simulateBackgroundActivity = (): void => {
    const candidates = accounts.filter((a) => a.watchActivity && a.status !== 'sleeping')
    const target = candidates[Math.floor(Math.random() * candidates.length)] ?? accounts[0]
    if (!target) return
    const newNotif: ActivityNotification = {
      id: `ntf-${Date.now()}`,
      accountId: target.id,
      accountName: target.name,
      accountColor: target.color,
      title: '任务已完成：4K 视频转码与 AI 索引就绪',
      detail: `后台检测到网页标题变为「✓ 渲染完成 - ${target.name}」`,
      time: '刚刚',
      read: false,
      kind: 'task-done'
    }
    setNotifications((prev) => [newNotif, ...prev])
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === target.id
          ? {
              ...a,
              unreadEvents: a.unreadEvents + 1,
              liveStatusText: '✓ 4K 转码与 AI 索引刚刚完成！'
            }
          : a
      )
    )
    notify(`【${target.name}】后台任务已完成`, '立即查看', () => enterAccount(target.id))
  }

  const handleCreateGroup = (name: string): string => {
    const id = `grp-${Date.now().toString(36)}`
    const color = PRESET_COLORS[groups.length % PRESET_COLORS.length]
    setGroups((prev) => [...prev, { id, name, color, description: '自定义分组' }])
    return id
  }

  const handleSaveAccount = (data: {
    name: string
    groupId: string
    email: string
    plan: AccountProfile['plan']
    color: string
    stickyColor: StickyColor
    stickyNote: string
    expiresAt?: string
    quotaLabel?: string
    watchActivity: boolean
  }): void => {
    setForceEmpty(false)
    if (formState.editing) {
      const targetId = formState.editing.id
      setAccounts((prev) => prev.map((a) => (a.id === targetId ? { ...a, ...data } : a)))
      notify(`已更新「${data.name}」的便签与分组设置`)
    } else {
      const hash = Math.random().toString(16).slice(2, 8)
      const created: AccountProfile = {
        id: `acc-${hash}`,
        partitionId: `persist:muse-${hash}`,
        ...data,
        unreadEvents: 0,
        liveStatusText: '独立空间已就绪 · muse.ai',
        idleMinutes: 0,
        status: 'online',
        memoryMB: 168,
        currentPath: '',
        history: [''],
        historyIndex: 0,
        videos: [
          {
            id: `v-${hash}`,
            title: '新空间测试素材_4K.mp4',
            folder: 'collections/getting-started',
            duration: '01:24',
            resolution: '4K 30fps',
            size: '312 MB',
            views: 1,
            aiIndexed: true,
            updatedAt: '刚刚'
          }
        ]
      }
      setAccounts((prev) => [...prev, created])
      setActiveId(created.id)
      notify(`已创建「${created.name}」并归入分组`)
    }
  }

  const handleApplyImport = (bundle: ExportBundle): void => {
    setForceEmpty(false)
    // 合并分组
    setGroups((prev) => {
      const exist = new Set(prev.map((g) => g.id))
      const added = bundle.groups.filter((g) => !exist.has(g.id))
      return [...prev, ...added]
    })
    // 合并账号（同名账号仅同步更新便签、分组与到期日，不覆盖本地会话状态）
    setAccounts((prev) => {
      const byName = new Map(prev.map((a) => [a.name, a]))
      const next = [...prev]
      for (const item of bundle.accounts) {
        const hit = byName.get(item.name)
        if (hit) {
          const idx = next.findIndex((x) => x.id === hit.id)
          next[idx] = {
            ...hit,
            groupId: item.groupId,
            stickyColor: item.stickyColor,
            stickyNote: item.stickyNote,
            expiresAt: item.expiresAt,
            quotaLabel: item.quotaLabel,
            watchActivity: item.watchActivity
          }
        } else {
          const hash = Math.random().toString(16).slice(2, 8)
          next.push({
            id: `acc-${hash}`,
            partitionId: `persist:muse-${hash}`,
            ...item,
            unreadEvents: 0,
            liveStatusText: '刚从配置文件导入 · 点击登录',
            idleMinutes: 0,
            status: 'sleeping',
            memoryMB: 0,
            currentPath: '',
            history: [''],
            historyIndex: 0,
            videos: []
          })
        }
      }
      return next
    })
    setSettings((s) => ({ ...s, ...bundle.settings }))
    notify('配置搬家包导入成功：已合并分组、便签与到期日（本机 Cookie 未受影响）')
  }

  const handleTriggerDownload = (account: AccountProfile, video: MuseVideoItem): void => {
    const newItem: DownloadRecord = {
      id: `dl-${Date.now()}`,
      accountId: account.id,
      accountName: account.name,
      accountColor: account.color,
      filename: video.title,
      targetDir: `Downloads\\MuseLauncher\\${account.name}\\2026-12-10`,
      size: video.size,
      progress: 100,
      status: 'completed',
      time: '刚刚自动归档'
    }
    setDownloads((prev) => [newItem, ...prev])
    notify(`已按账号归档至：...\\${account.name}\\2026-12-10\\${video.title}`)
  }

  const handleDeleteAccount = (clearCookies: boolean): void => {
    if (!deletingAcc) return
    const rest = accounts.filter((a) => a.id !== deletingAcc.id)
    setAccounts(rest)
    if (activeId === deletingAcc.id && rest[0]) setActiveId(rest[0].id)
    notify(`已移除「${deletingAcc.name}」${clearCookies ? '并清空本地 Cookie' : ''}`)
  }

  const canBack = layoutMode === 'single' && !!activeAccount && activeAccount.historyIndex > 0
  const canForward =
    layoutMode === 'single' &&
    !!activeAccount &&
    activeAccount.historyIndex < activeAccount.history.length - 1

  return (
    <div
      className="flex h-screen w-screen select-none gap-2.5 overflow-hidden p-2.5 text-sm"
      style={{ background: 'var(--a-backdrop)', color: 'var(--a-text)' }}
    >
      {/* 左侧悬浮毛玻璃账号空间坞（支持按分组折叠 + 彩色便利贴小圆点 + 到期预警红点） */}
      <aside
        className="apple-glass flex h-full shrink-0 flex-col rounded-[20px] transition-[width] duration-200"
        style={{ width: collapsed ? 68 : 276, boxShadow: 'var(--a-shadow-card)' }}
      >
        {/* 顶部品牌 */}
        <div className="flex h-12 shrink-0 items-center justify-between px-4">
          <div className="flex min-w-0 items-center gap-2.5">
            <div
              className="flex size-7 shrink-0 items-center justify-center rounded-xl text-xs font-bold"
              style={{ background: 'var(--a-cta)', color: 'var(--a-cta-fg)' }}
            >
              M
            </div>
            {!collapsed && (
              <div className="truncate text-sm font-semibold tracking-tight">
                Muse Studio
                <span
                  className="ml-1.5 rounded-full px-1.5 py-0.5 font-mono text-[10px] font-semibold"
                  style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                >
                  V2
                </span>
              </div>
            )}
          </div>
          {!collapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              title="收起空间坞"
              className="rounded-full p-1.5"
              style={{ color: 'var(--a-muted)' }}
            >
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            </button>
          )}
        </div>

        {/* Spotlight 搜索框 */}
        {!collapsed ? (
          <div className="px-3 pb-2">
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex h-9 w-full items-center justify-between rounded-full border px-3.5 text-xs transition-colors"
              style={{
                background: 'var(--a-surface)',
                borderColor: 'var(--a-border)',
                color: 'var(--a-muted)'
              }}
            >
              <span className="flex items-center gap-2">
                <Search className="size-3.5" strokeWidth={1.75} />
                搜账号或便利贴…
              </span>
              <kbd className="font-mono text-[10px]" style={{ color: 'var(--a-subtle)' }}>
                Ctrl K
              </kbd>
            </button>
          </div>
        ) : (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              title="展开空间坞"
              className="rounded-full p-2"
              style={{ color: 'var(--a-muted)' }}
            >
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            </button>
          </div>
        )}

        {/* 视图快捷入口：3×3 监控墙 & Bento 总览 */}
        <div className="space-y-0.5 px-2.5 pb-1">
          <button
            type="button"
            onClick={() => setLayoutMode('grid')}
            title="3×3 同屏监控墙"
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors"
            style={{
              background: layoutMode === 'grid' ? 'var(--a-active)' : 'transparent',
              justifyContent: collapsed ? 'center' : 'flex-start'
            }}
          >
            <Grid3x3 className="size-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span>3×3 同屏监控墙</span>}
          </button>
          <button
            type="button"
            onClick={() => setLayoutMode('bento')}
            title="Bento 空间总览与到期看板"
            className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors"
            style={{
              background: layoutMode === 'bento' ? 'var(--a-active)' : 'transparent',
              justifyContent: collapsed ? 'center' : 'flex-start'
            }}
          >
            <LayoutDashboard className="size-4 shrink-0" strokeWidth={1.75} />
            {!collapsed && <span>Bento 总览与便签墙</span>}
          </button>
        </div>

        {/* 按分组归类的账号列表 */}
        <div className="flex-1 space-y-2.5 overflow-y-auto px-2.5 py-2">
          {groups.map((grp) => {
            const list = visibleAccounts.filter((a) => a.groupId === grp.id)
            if (list.length === 0 && !forceEmpty) return null
            const isGrpCollapsed = !!collapsedGroups[grp.id]
            return (
              <div key={grp.id} className="space-y-0.5">
                {!collapsed && (
                  <div className="flex items-center justify-between px-2 py-1 text-[11px] font-medium">
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))
                      }
                      className="inline-flex min-w-0 items-center gap-1.5 truncate"
                      style={{ color: 'var(--a-subtle)' }}
                    >
                      {isGrpCollapsed ? (
                        <ChevronRight className="size-3 shrink-0" />
                      ) : (
                        <ChevronDown className="size-3 shrink-0" />
                      )}
                      <span
                        className="size-1.5 shrink-0 rounded-full"
                        style={{ background: grp.color }}
                      />
                      <span className="truncate">{grp.name}</span>
                      <span className="tabular-nums opacity-75">({list.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveGroupId(grp.id)
                        setLayoutMode('grid')
                      }}
                      title={`一键在分屏墙铺开「${grp.name}」`}
                      className="inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] transition-colors hover:opacity-100"
                      style={{
                        background:
                          layoutMode === 'grid' && activeGroupId === grp.id
                            ? 'var(--a-accent-soft)'
                            : 'transparent',
                        color:
                          layoutMode === 'grid' && activeGroupId === grp.id
                            ? 'var(--a-accent)'
                            : 'var(--a-subtle)'
                      }}
                    >
                      <Grid3x3 className="size-3" />
                      分屏
                    </button>
                  </div>
                )}

                {(!isGrpCollapsed || collapsed) &&
                  list.map((acc) => {
                    const isSelected = layoutMode === 'single' && activeAccount?.id === acc.id
                    const expDays = daysUntilExpiry(acc.expiresAt)
                    const isExpiring = expDays !== null && expDays <= settings.expiryWarnDays
                    const stickyDot =
                      acc.stickyColor !== 'none' && acc.stickyNote
                        ? STICKY_STYLES[acc.stickyColor].dot
                        : null

                    return (
                      <div
                        key={acc.id}
                        onClick={() => enterAccount(acc.id)}
                        title={
                          collapsed
                            ? `${acc.name}${acc.stickyNote ? `\n便签：${acc.stickyNote}` : ''}`
                            : acc.stickyNote || acc.email
                        }
                        className="group relative flex cursor-pointer items-center gap-2.5 rounded-2xl px-2 py-1.5 transition-all"
                        style={{
                          background: isSelected ? 'var(--a-surface)' : 'transparent',
                          boxShadow: isSelected ? 'var(--a-shadow-card)' : 'none',
                          justifyContent: collapsed ? 'center' : 'flex-start'
                        }}
                      >
                        <div className="relative shrink-0">
                          <div
                            className="flex size-8 items-center justify-center rounded-xl text-xs font-semibold text-white"
                            style={{
                              background: acc.color,
                              opacity: acc.status === 'sleeping' ? 0.42 : 1
                            }}
                          >
                            {Array.from(acc.name)[0]}
                          </div>
                          {acc.unreadEvents > 0 && (
                            <span className="absolute -top-1 -right-1 flex size-3.5 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                              {acc.unreadEvents}
                            </span>
                          )}
                          {acc.status !== 'sleeping' && (
                            <span
                              className="absolute -right-0.5 -bottom-0.5 size-2.5 rounded-full border-2"
                              style={{
                                background: acc.status === 'detached' ? '#3b82f6' : '#10b981',
                                borderColor: 'var(--a-surface)'
                              }}
                            />
                          )}
                        </div>

                        {!collapsed && (
                          <>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className="truncate text-xs font-medium tracking-tight"
                                  style={{
                                    color:
                                      acc.status === 'sleeping'
                                        ? 'var(--a-muted)'
                                        : 'var(--a-text)'
                                  }}
                                >
                                  {acc.name}
                                </span>
                                {stickyDot && (
                                  <span
                                    className="size-2 shrink-0 rounded-[3px]"
                                    style={{ background: stickyDot }}
                                    title={`便利贴：${acc.stickyNote}`}
                                  />
                                )}
                                {isExpiring && (
                                  <span
                                    className="shrink-0 rounded px-1 text-[9px] font-semibold"
                                    style={{
                                      background:
                                        expDays! < 0
                                          ? 'rgba(239,68,68,0.16)'
                                          : 'rgba(245,158,11,0.18)',
                                      color: expDays! < 0 ? '#dc2626' : '#d97706'
                                    }}
                                  >
                                    {expDays! < 0 ? '过期' : `${expDays}天`}
                                  </span>
                                )}
                              </div>
                              <div
                                className="mt-0.5 truncate text-[10px]"
                                style={{ color: 'var(--a-muted)' }}
                              >
                                {acc.status === 'sleeping'
                                  ? acc.autoSlept
                                    ? '自动休眠 · 0 MB'
                                    : '已休眠 · 0 MB'
                                  : acc.stickyNote || acc.email}
                              </div>
                            </div>

                            <div
                              className="hidden shrink-0 items-center gap-0.5 group-hover:flex"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => setFormState({ open: true, editing: acc })}
                                title="编辑便签/到期日/分组"
                                className="rounded-full p-1"
                                style={{ color: 'var(--a-muted)' }}
                              >
                                <Edit3 className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => toggleSleep(acc.id)}
                                title={acc.status === 'sleeping' ? '唤醒' : '休眠'}
                                className="rounded-full p-1"
                                style={{ color: 'var(--a-muted)' }}
                              >
                                <Moon className="size-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingAcc(acc)}
                                title="移除"
                                className="rounded-full p-1 text-red-500/80"
                              >
                                <Trash2 className="size-3" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    )
                  })}
              </div>
            )
          })}
        </div>

        {/* 空间坞底部操作区 */}
        <div
          className="flex items-center gap-1.5 border-t p-3"
          style={{ borderColor: 'var(--a-border)' }}
        >
          {!collapsed ? (
            <button
              type="button"
              onClick={() => setFormState({ open: true })}
              className="apple-pill-cta flex h-9 flex-1 items-center justify-center gap-1.5 text-xs font-medium"
            >
              <Plus className="size-3.5" strokeWidth={1.75} />
              新建空间
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setFormState({ open: true })}
              title="新建空间"
              className="apple-pill-cta mx-auto flex size-9 items-center justify-center"
            >
              <Plus className="size-4" strokeWidth={1.75} />
            </button>
          )}

          {!collapsed && (
            <>
              <button
                type="button"
                onClick={() => setImportExportOpen(true)}
                title="一键导入 / 导出配置（搬家箱）"
                className="flex size-9 items-center justify-center rounded-full border transition-colors"
                style={{
                  background: 'var(--a-surface)',
                  borderColor: 'var(--a-border)',
                  color: 'var(--a-muted)'
                }}
              >
                <FileJson className="size-4" strokeWidth={1.75} />
              </button>
              <button
                type="button"
                onClick={() => setSettingsOpen(true)}
                title="偏好设置"
                className="flex size-9 items-center justify-center rounded-full border transition-colors"
                style={{
                  background: 'var(--a-surface)',
                  borderColor: 'var(--a-border)',
                  color: 'var(--a-muted)'
                }}
              >
                <Settings className="size-4" strokeWidth={1.75} />
              </button>
            </>
          )}
        </div>
      </aside>

      {/* 右侧圆角主舞台卡片 */}
      <main
        className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-[20px] border"
        style={{
          background: 'var(--a-surface)',
          borderColor: 'var(--a-border)',
          boxShadow: 'var(--a-shadow-card)'
        }}
      >
        {/* Apple 顶部胶囊导航栏 */}
        <header
          className="flex h-12 shrink-0 items-center justify-between gap-2.5 border-b px-4"
          style={{ borderColor: 'var(--a-border)' }}
        >
          {/* 左：网页导航 */}
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={!canBack}
              onClick={() => activeAccount && stepHistory(activeAccount.id, -1)}
              className="flex size-8 items-center justify-center rounded-full disabled:opacity-25"
              style={{ color: 'var(--a-muted)' }}
            >
              <ArrowLeft className="size-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={!canForward}
              onClick={() => activeAccount && stepHistory(activeAccount.id, 1)}
              className="flex size-8 items-center justify-center rounded-full disabled:opacity-25"
              style={{ color: 'var(--a-muted)' }}
            >
              <ArrowRight className="size-4" strokeWidth={1.75} />
            </button>
            <button
              type="button"
              disabled={layoutMode !== 'single' || !activeAccount}
              onClick={() => activeAccount && reloadAccount(activeAccount.id)}
              className="flex size-8 items-center justify-center rounded-full disabled:opacity-25"
              style={{ color: 'var(--a-muted)' }}
            >
              <RotateCw
                className={`size-3.5 ${activeAccount?.status === 'loading' ? 'animate-spin' : ''}`}
                strokeWidth={1.75}
              />
            </button>
            <button
              type="button"
              disabled={layoutMode !== 'single' || !activeAccount}
              onClick={() => activeAccount && navigatePath(activeAccount.id, '')}
              className="flex size-8 items-center justify-center rounded-full disabled:opacity-25"
              style={{ color: 'var(--a-muted)' }}
            >
              <Home className="size-3.5" strokeWidth={1.75} />
            </button>
          </div>

          {/* 中：胶囊地址栏 */}
          <div
            className="flex h-8 max-w-md min-w-0 flex-1 items-center justify-between gap-2 rounded-full border px-3.5"
            style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <Lock className="size-3 shrink-0 text-emerald-500" strokeWidth={1.75} />
              <span className="truncate text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
                {layoutMode === 'grid'
                  ? `muse://monitor/${gridDensity}`
                  : layoutMode === 'bento'
                    ? 'muse://workspace/bento-notes'
                    : activeAccount
                      ? `https://muse.ai/${activeAccount.currentPath}`
                      : 'muse://empty'}
              </span>
            </div>
            {layoutMode === 'single' && activeAccount && (
              <span
                className="hidden shrink-0 items-center gap-1.5 font-mono text-[10px] md:inline-flex"
                style={{ color: 'var(--a-subtle)' }}
              >
                <span className="size-1.5 rounded-full" style={{ background: activeAccount.color }} />
                {activeAccount.partitionId}
              </span>
            )}
          </div>

          {/* 右：视图分段胶囊 + 动静通知铃铛 + 下载中心 + 独立小窗 */}
          <div className="flex items-center gap-1.5">
            <div
              className="flex h-8 items-center rounded-full p-0.5 text-xs"
              style={{ background: 'var(--a-surface-subtle)' }}
            >
              {(
                [
                  ['grid', Grid3x3, '3×3 监控'],
                  ['bento', LayoutDashboard, 'Bento 便签'],
                  ['single', Square, '专注舞台']
                ] as const
              ).map(([id, Icon, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setLayoutMode(id)}
                  className="inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all"
                  style={{
                    background: layoutMode === id ? 'var(--a-surface)' : 'transparent',
                    color: layoutMode === id ? 'var(--a-text)' : 'var(--a-muted)',
                    boxShadow: layoutMode === id ? 'var(--a-shadow-card)' : 'none'
                  }}
                >
                  <Icon className="size-3.5" strokeWidth={1.75} />
                  <span className="hidden lg:inline">{label}</span>
                </button>
              ))}
            </div>

            {/* 网页动静与任务完成通知铃铛 */}
            <button
              type="button"
              onClick={() => setActivityOpen(true)}
              title="后台任务完成 / 网页动静提醒中心"
              className="relative inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors"
              style={{
                background: unreadNotifCount > 0 ? 'var(--a-accent-soft)' : 'var(--a-surface-subtle)',
                borderColor: unreadNotifCount > 0 ? 'var(--a-accent)' : 'var(--a-border)',
                color: unreadNotifCount > 0 ? 'var(--a-accent)' : 'var(--a-text)'
              }}
            >
              <Bell className="size-3.5" strokeWidth={1.75} />
              {unreadNotifCount > 0 && (
                <span className="tabular-nums font-semibold">{unreadNotifCount}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setDownloadsOpen(true)}
              title="下载智能分流中心"
              className="relative inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            >
              <Download className="size-3.5" strokeWidth={1.75} />
              <span className="tabular-nums">{downloads.length}</span>
              {activeDownloadsCount > 0 && (
                <span className="size-1.5 rounded-full" style={{ background: 'var(--a-accent)' }} />
              )}
            </button>

            {layoutMode === 'single' && activeAccount && (
              <button
                type="button"
                onClick={() => toggleDetach(activeAccount.id)}
                className="inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-xs font-medium"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              >
                {activeAccount.status === 'detached' ? (
                  <PanelTopOpen className="size-3.5" strokeWidth={1.75} />
                ) : (
                  <PictureInPicture2 className="size-3.5" strokeWidth={1.75} />
                )}
              </button>
            )}
          </div>
        </header>

        {/* 主内容区域 */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          {visibleAccounts.length === 0 ? (
            <PrototypeEmptyState onCreate={() => setFormState({ open: true })} />
          ) : layoutMode === 'grid' ? (
            <GridMonitorStage
              theme={theme}
              groups={groups}
              accounts={visibleAccounts}
              settings={settings}
              density={gridDensity}
              activeGroupId={activeGroupId}
              groupSectionsEnabled={groupSectionsEnabled}
              onToggleGroupSections={() => setGroupSectionsEnabled((v) => !v)}
              onChangeDensity={setGridDensity}
              onSelectGroup={setActiveGroupId}
              onEnterAccount={enterAccount}
              onToggleSleep={toggleSleep}
              onToggleWatch={toggleWatch}
              onDetachAccount={toggleDetach}
              onWakeAll={wakeAllAccounts}
              onSleepIdle={triggerAutoSleepDemo}
              onFocusGroupOnly={focusGroupOnly}
              onToggleGroupWatch={toggleGroupWatch}
            />
          ) : layoutMode === 'bento' ? (
            <BentoOverviewStage
              theme={theme}
              groups={groups}
              accounts={visibleAccounts}
              downloads={downloads}
              settings={settings}
              activeGroupId={activeGroupId}
              onSelectGroup={setActiveGroupId}
              onEnterAccount={enterAccount}
              onDetachAccount={toggleDetach}
              onToggleSleep={toggleSleep}
              onEditAccount={(acc) => setFormState({ open: true, editing: acc })}
              onOpenCreate={() => setFormState({ open: true })}
              onOpenDownloads={() => setDownloadsOpen(true)}
              onOpenGrid={() => setLayoutMode('grid')}
              onTriggerAutoSleepDemo={triggerAutoSleepDemo}
            />
          ) : (
            activeAccount && (
              <MuseAccountStage
                theme={theme}
                account={activeAccount}
                settings={settings}
                onNavigatePath={navigatePath}
                onTriggerDownload={handleTriggerDownload}
                onWakeUp={toggleSleep}
                onAttachBack={toggleDetach}
                onFocusDetached={() => setShowFloatingDetached(true)}
                onEditAccount={(acc) => setFormState({ open: true, editing: acc })}
              />
            )
          )}

          {/* 独立小窗悬浮预览 */}
          {detachedAccount && showFloatingDetached && !forceEmpty && (
            <div
              className="fixed top-20 right-7 z-30 flex h-[340px] w-[440px] max-w-[calc(100vw-48px)] flex-col overflow-hidden rounded-[22px] border"
              style={{
                background: 'var(--a-surface)',
                borderColor: 'var(--a-border-strong)',
                boxShadow: 'var(--a-shadow-float)'
              }}
            >
              <div
                className="flex h-10 shrink-0 items-center justify-between border-b px-4 text-xs"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: detachedAccount.color }}
                  />
                  <span className="truncate font-semibold">独立小窗 · {detachedAccount.name}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => toggleDetach(detachedAccount.id)}
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                    style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                  >
                    收回主舞台
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFloatingDetached(false)}
                    className="rounded-full p-1"
                    style={{ color: 'var(--a-muted)' }}
                  >
                    <X className="size-3.5" />
                  </button>
                </div>
              </div>
              <div className="min-h-0 flex-1">
                <MuseAccountStage
                  theme={theme}
                  account={{ ...detachedAccount, status: 'online' }}
                  settings={settings}
                  onNavigatePath={navigatePath}
                  onTriggerDownload={handleTriggerDownload}
                  onWakeUp={toggleSleep}
                  onAttachBack={toggleDetach}
                  onFocusDetached={() => {}}
                  onEditAccount={(acc) => setFormState({ open: true, editing: acc })}
                />
              </div>
            </div>
          )}
        </div>
      </main>

      {/* 顶部居中 Apple 动态岛通知横幅 */}
      {toast && (
        <div
          className="fixed top-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full px-5 py-2.5 text-xs font-medium shadow-xl"
          style={{ background: 'var(--a-hero-dark)', color: 'var(--a-hero-dark-fg)' }}
        >
          <span>{toast.msg}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.()
                setToast(null)
              }}
              className="rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-semibold text-white hover:bg-white/28"
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}

      {/* 右下角可折叠「V2 功能一键演练与外观控制台」 */}
      <div className="fixed right-5 bottom-5 z-40">
        {!inspectorOpen ? (
          <button
            type="button"
            onClick={() => setInspectorOpen(true)}
            className="apple-glass inline-flex h-9 items-center gap-2 rounded-full px-4 text-xs font-medium"
            style={{ boxShadow: 'var(--a-shadow-float)' }}
          >
            <SlidersHorizontal className="size-3.5" strokeWidth={1.75} />
            V2 交互演练台
          </button>
        ) : (
          <div
            className="apple-glass w-72 rounded-[20px] p-3.5 text-xs"
            style={{ boxShadow: 'var(--a-shadow-float)' }}
          >
            <div className="flex items-center justify-between pb-2.5">
              <span className="font-semibold tracking-tight">V2 原型一键演练台</span>
              <button
                type="button"
                onClick={() => setInspectorOpen(false)}
                style={{ color: 'var(--a-muted)' }}
              >
                <X className="size-3.5" />
              </button>
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={simulateBackgroundActivity}
                className="flex w-full items-center justify-center gap-1.5 rounded-full border py-1.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                style={{ background: 'var(--a-accent-soft)', borderColor: 'var(--a-border)', color: 'var(--a-accent)' }}
              >
                <Bell className="size-3" /> 模拟后台账号任务完成（鸣笛）
              </button>

              <button
                type="button"
                onClick={triggerAutoSleepDemo}
                className="flex w-full items-center justify-center gap-1.5 rounded-full border py-1.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
              >
                <Zap className="size-3" /> 模拟闲置 15m（触发自动休眠）
              </button>

              <button
                type="button"
                onClick={() => setImportExportOpen(true)}
                className="flex w-full items-center justify-center gap-1.5 rounded-full border py-1.5 text-[11px] font-medium transition-opacity hover:opacity-85"
                style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
              >
                <FileJson className="size-3" /> 体验配置一键导入/导出搬家
              </button>

              <div
                className="grid grid-cols-2 gap-1 rounded-full p-0.5 pt-0.5"
                style={{ background: 'var(--a-surface-subtle)' }}
              >
                <button
                  type="button"
                  onClick={() => setTheme('apple-light')}
                  className="inline-flex items-center justify-center gap-1 rounded-full py-1 text-[11px] font-medium"
                  style={{
                    background: theme === 'apple-light' ? 'var(--a-surface)' : 'transparent',
                    boxShadow: theme === 'apple-light' ? 'var(--a-shadow-card)' : 'none'
                  }}
                >
                  <Sun className="size-3" /> 银白浅色
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('apple-dark')}
                  className="inline-flex items-center justify-center gap-1 rounded-full py-1 text-[11px] font-medium"
                  style={{
                    background: theme === 'apple-dark' ? 'var(--a-surface)' : 'transparent',
                    boxShadow: theme === 'apple-dark' ? 'var(--a-shadow-card)' : 'none'
                  }}
                >
                  <Moon className="size-3" /> 深空暗黑
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 弹窗与抽屉组 */}
      <AccountFormModal
        open={formState.open}
        editing={formState.editing}
        groups={groups}
        onClose={() => setFormState({ open: false })}
        onCreateGroup={handleCreateGroup}
        onSave={handleSaveAccount}
      />
      <ImportExportModal
        open={importExportOpen}
        groups={groups}
        accounts={accounts}
        settings={settings}
        onClose={() => setImportExportOpen(false)}
        onApplyImport={handleApplyImport}
      />
      <ActivityDrawer
        open={activityOpen}
        items={notifications}
        onClose={() => setActivityOpen(false)}
        onClickItem={(n) => {
          setActivityOpen(false)
          enterAccount(n.accountId)
        }}
        onMarkAllRead={() => {
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))
          setAccounts((prev) => prev.map((a) => ({ ...a, unreadEvents: 0 })))
        }}
        onSimulateEvent={simulateBackgroundActivity}
      />
      <DeleteConfirmModal
        account={deletingAcc}
        onClose={() => setDeletingAcc(undefined)}
        onConfirm={handleDeleteAccount}
      />
      <CommandPaletteModal
        open={cmdOpen}
        accounts={visibleAccounts}
        onClose={() => setCmdOpen(false)}
        onSelectAccount={enterAccount}
        onNewAccount={() => setFormState({ open: true })}
      />
      <DownloadsDrawer
        open={downloadsOpen}
        records={downloads}
        settings={settings}
        onClose={() => setDownloadsOpen(false)}
      />
      <SettingsModal
        open={settingsOpen}
        settings={settings}
        onChange={(p) => setSettings((s) => ({ ...s, ...p }))}
        onOpenImportExport={() => setImportExportOpen(true)}
        onClose={() => setSettingsOpen(false)}
      />
    </div>
  )
}
