import {
  ChevronDown,
  ChevronRight,
  Edit3,
  FileJson,
  FolderPlus,
  Grid3x3,
  GripVertical,
  LayoutDashboard,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Sun
} from 'lucide-react'
import { useState, type DragEvent } from 'react'
import type { Account, AccountGroup } from '@shared/types'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'
import { AccountItem } from './AccountItem'

export type MainMode = 'single' | 'bento' | 'grid'

type DragPayload = { type: 'account'; id: string } | { type: 'group'; id: string }

interface Props {
  collapsed: boolean
  nativeFullscreen?: boolean
  mainMode: MainMode
  activeGroupId: string
  onSelectMode: (mode: MainMode) => void
  onOpenGroupGrid: (groupId: string) => void
  onSelectAccount: (id: string) => void
  onEditAccount: (acc: Account) => void
  onCreateGroup: () => void
  onEditGroup: (grp: AccountGroup) => void
  onCreateAccountInGroup: (groupId?: string) => void
  onOpenSpotlight: () => void
  onOpenImportExport: () => void
  onToggleCollapsed: () => void
  onOpenSettings: () => void
}

export function Sidebar({
  collapsed,
  nativeFullscreen = false,
  mainMode,
  activeGroupId,
  onSelectMode,
  onOpenGroupGrid,
  onSelectAccount,
  onEditAccount,
  onCreateGroup,
  onEditGroup,
  onCreateAccountInGroup,
  onOpenSpotlight,
  onOpenImportExport,
  onToggleCollapsed,
  onOpenSettings
}: Props) {
  const { groups, accounts, activeId, settings, autoSleptIds } = useAccounts()
  const states = useViews((s) => s.states)

  const [dragItem, setDragItem] = useState<DragPayload | null>(null)
  const [overAccountId, setOverAccountId] = useState<string | null>(null)
  const [overGroupId, setOverGroupId] = useState<string | null>(null)
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({})

  const isMac = api.platform === 'darwin'
  const openCount = Object.keys(states).length
  const isDark = settings?.theme === 'dark'
  const warnDays = settings?.expiryWarnDays ?? 7
  const autoSleptSet = new Set(autoSleptIds)

  const toggleTheme = (): void => {
    void api.settings.update({ theme: isDark ? 'light' : 'dark' })
  }

  const clearDrag = (): void => {
    setDragItem(null)
    setOverAccountId(null)
    setOverGroupId(null)
  }

  /** 拖放落到某分组（标题行或空分组槽） */
  const handleDropOnGroup = (targetGroupId: string) => (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!dragItem) return

    if (dragItem.type === 'group') {
      if (dragItem.id !== targetGroupId) {
        const ids = groups.map((g) => g.id).filter((id) => id !== dragItem.id)
        const targetIdx = ids.indexOf(targetGroupId)
        ids.splice(targetIdx >= 0 ? targetIdx : ids.length, 0, dragItem.id)
        useAccounts
          .getState()
          .setGroups(ids.map((id, i) => ({ ...groups.find((g) => g.id === id)!, order: i })))
        void api.groups.reorder(ids)
      }
    } else if (dragItem.type === 'account') {
      // 原子移动账号到目标分组（空分组也能完美接住！）
      void api.accounts.move(dragItem.id, targetGroupId)
      // 若该分组此前是折叠的，自动展开方便立刻看到拖入的账号
      if (collapsedGroups[targetGroupId]) {
        setCollapsedGroups((prev) => ({ ...prev, [targetGroupId]: false }))
      }
    }
    clearDrag()
  }

  /** 拖放落到某账号卡片上 */
  const handleDropOnAccount = (targetAcc: Account) => (e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (!dragItem) return

    if (dragItem.type === 'account' && dragItem.id !== targetAcc.id && targetAcc.groupId) {
      void api.accounts.move(dragItem.id, targetAcc.groupId, targetAcc.id)
    } else if (dragItem.type === 'group' && targetAcc.groupId && dragItem.id !== targetAcc.groupId) {
      const ids = groups.map((g) => g.id).filter((id) => id !== dragItem.id)
      const targetIdx = ids.indexOf(targetAcc.groupId)
      ids.splice(targetIdx >= 0 ? targetIdx : ids.length, 0, dragItem.id)
      void api.groups.reorder(ids)
    }
    clearDrag()
  }

  return (
    <aside
      className={cn(
        'apple-glass my-2.5 ml-2.5 flex shrink-0 flex-col rounded-[20px] shadow-[var(--a-shadow-card)] transition-[width] duration-200',
        collapsed ? 'w-[68px]' : 'w-[274px]'
      )}
    >
      {/* 顶部品牌区（可拖动窗口；macOS 非全屏时顶部留出左上角红黄绿交通灯空间） */}
      <div
        className={cn(
          'drag flex shrink-0 items-center justify-between',
          isMac && !nativeFullscreen ? 'mt-7 h-10' : 'h-12',
          collapsed ? 'justify-center' : 'px-4'
        )}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-xl bg-[var(--a-cta)] text-xs font-bold text-[var(--a-cta-fg)]">
            M
          </div>
          {!collapsed && (
            <div className="flex items-center gap-1.5 truncate text-sm font-semibold tracking-tight">
              Muse Studio
              <span className="rounded-full bg-[var(--a-accent-soft)] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[var(--a-accent)]">
                V2
              </span>
            </div>
          )}
        </div>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="收起空间坞"
            className="no-drag rounded-full p-1.5 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
          >
            <PanelLeftClose className="size-4" strokeWidth={1.75} />
          </button>
        )}
      </div>

      {/* Spotlight 搜索胶囊 */}
      {!collapsed ? (
        <div className="px-3 pb-2">
          <button
            type="button"
            onClick={onOpenSpotlight}
            className="no-drag flex h-9 w-full items-center justify-between rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-3.5 text-xs text-[var(--a-muted)] transition-colors hover:border-[var(--a-border-strong)]"
          >
            <span className="flex items-center gap-2">
              <Search className="size-3.5" strokeWidth={1.75} />
              搜账号或便利贴…
            </span>
            <kbd className="font-mono text-[10px] text-[var(--a-subtle)]">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          </button>
        </div>
      ) : (
        <div className="flex justify-center pb-2">
          <button
            type="button"
            onClick={onToggleCollapsed}
            title="展开空间坞"
            className="no-drag rounded-full p-2 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
          >
            <PanelLeftOpen className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* 核心视图入口 */}
      <div className="space-y-0.5 px-2.5 pb-1">
        <button
          type="button"
          onClick={() => onSelectMode('grid')}
          title="同屏分屏监控墙（1×2 / 2×2 / 3×3）"
          className={cn(
            'no-drag flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors',
            collapsed ? 'justify-center' : 'justify-start',
            mainMode === 'grid'
              ? 'bg-[var(--a-active)] text-[var(--a-text)]'
              : 'text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]'
          )}
        >
          <Grid3x3 className="size-4 shrink-0" strokeWidth={1.75} />
          {!collapsed && <span>同屏分屏监控墙</span>}
        </button>

        <button
          type="button"
          onClick={() => onSelectMode('bento')}
          title="Bento 便签总览与到期看板"
          className={cn(
            'no-drag flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors',
            collapsed ? 'justify-center' : 'justify-start',
            mainMode === 'bento'
              ? 'bg-[var(--a-active)] text-[var(--a-text)]'
              : 'text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]'
          )}
        >
          <LayoutDashboard className="size-4 shrink-0" strokeWidth={1.75} />
          {!collapsed && <span>Bento 总览与便签墙</span>}
        </button>
      </div>

      {/* 分组空间栏标题 + 独立「新建分组」「新建空间」双按钮 */}
      {!collapsed && (
        <div className="flex items-center justify-between px-3.5 pt-2 pb-1">
          <span className="text-[11px] font-medium text-[var(--a-subtle)]">
            分组空间 · {accounts.length}
            {openCount > 0 && (
              <span className="ml-1.5 text-emerald-600 dark:text-emerald-400">
                {openCount} 在线
              </span>
            )}
          </span>
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              onClick={onCreateGroup}
              title="新建分组"
              className="no-drag inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <FolderPlus className="size-3.5" strokeWidth={1.75} />
              建组
            </button>
            <button
              type="button"
              onClick={() => onCreateAccountInGroup()}
              title="新建账号空间 (Ctrl+N)"
              className="no-drag rounded-full p-1 text-[var(--a-muted)] transition-colors hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
            >
              <Plus className="size-3.5" strokeWidth={1.75} />
            </button>
          </div>
        </div>
      )}

      {/* 按分组归类的账号列表（支持：拖拽分组排序 + 拖拽账号到任意分组/空分组槽 + 分组右键菜单） */}
      <div className={cn('flex-1 space-y-2 overflow-y-auto py-1', collapsed ? 'px-2' : 'px-2.5')}>
        {groups.map((grp) => {
          const list = accounts.filter((a) => a.groupId === grp.id)
          const isGrpCollapsed = !!collapsedGroups[grp.id]
          const isGrpGridActive = mainMode === 'grid' && activeGroupId === grp.id
          const isAccountHoveringThisGroup =
            dragItem?.type === 'account' && overGroupId === grp.id
          const isGroupHoveringThisGroup =
            dragItem?.type === 'group' && dragItem.id !== grp.id && overGroupId === grp.id

          return (
            <div
              key={grp.id}
              onDragOver={(e) => {
                if (!dragItem) return
                e.preventDefault()
                setOverGroupId(grp.id)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                  if (overGroupId === grp.id) setOverGroupId(null)
                }
              }}
              onDrop={handleDropOnGroup(grp.id)}
              className={cn(
                'space-y-0.5 rounded-2xl p-1 transition-all',
                isAccountHoveringThisGroup &&
                  'bg-[var(--a-accent-soft)] ring-1 ring-dashed ring-[var(--a-accent)]',
                isGroupHoveringThisGroup && 'ring-2 ring-[var(--a-accent)]'
              )}
            >
              {!collapsed && (
                <div
                  draggable
                  onDragStart={(e) => {
                    e.stopPropagation()
                    e.dataTransfer.effectAllowed = 'move'
                    e.dataTransfer.setData('text/plain', `group:${grp.id}`)
                    setDragItem({ type: 'group', id: grp.id })
                  }}
                  onDragEnd={clearDrag}
                  onContextMenu={(e) => {
                    e.preventDefault()
                    e.stopPropagation()
                    api.groups.showContextMenu(grp.id)
                  }}
                  title="可拖动排序 · 可拖入账号到此组 · 右键查看更多操作"
                  className="group/hdr flex cursor-grab items-center justify-between rounded-xl px-1.5 py-1 text-[11px] font-medium transition-colors hover:bg-[var(--a-hover)] active:cursor-grabbing"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({ ...prev, [grp.id]: !prev[grp.id] }))
                    }
                    className="no-drag inline-flex min-w-0 flex-1 items-center gap-1 truncate text-left text-[var(--a-subtle)] hover:text-[var(--a-text)]"
                  >
                    <GripVertical className="size-3 shrink-0 opacity-35 group-hover/hdr:opacity-80" />
                    {isGrpCollapsed ? (
                      <ChevronRight className="size-3 shrink-0" />
                    ) : (
                      <ChevronDown className="size-3 shrink-0" />
                    )}
                    <span
                      className="size-2 shrink-0 rounded-full"
                      style={{ background: grp.color }}
                    />
                    <span className="truncate font-semibold text-[var(--a-text)]/85">
                      {grp.name}
                    </span>
                    <span className="tabular-nums opacity-70">({list.length})</span>
                  </button>

                  <div className="flex shrink-0 items-center gap-0.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onEditGroup(grp)
                      }}
                      title="编辑分组名称/颜色"
                      className="no-drag hidden rounded-full p-1 text-[var(--a-muted)] group-hover/hdr:inline-flex hover:bg-[var(--a-surface)] hover:text-[var(--a-text)]"
                    >
                      <Edit3 className="size-3" />
                    </button>
                    {list.length > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          onOpenGroupGrid(grp.id)
                        }}
                        title={`一键在分屏墙铺开「${grp.name}」`}
                        className={cn(
                          'no-drag inline-flex items-center gap-1 rounded-full px-1.5 py-0.5 text-[10px] transition-colors',
                          isGrpGridActive
                            ? 'bg-[var(--a-accent-soft)] text-[var(--a-accent)]'
                            : 'text-[var(--a-subtle)] hover:bg-[var(--a-surface)] hover:text-[var(--a-text)]'
                        )}
                      >
                        <Grid3x3 className="size-3" />
                        分屏
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 组内账号列表 或 空分组虚线落脚槽 */}
              {(!isGrpCollapsed || collapsed) &&
                (list.length > 0 ? (
                  list.map((a) => {
                    const globalIdx = accounts.findIndex((x) => x.id === a.id)
                    return (
                      <AccountItem
                        key={a.id}
                        account={a}
                        index={globalIdx}
                        active={mainMode === 'single' && a.id === activeId}
                        state={states[a.id]}
                        autoSlept={autoSleptSet.has(a.id)}
                        warnDays={warnDays}
                        collapsed={collapsed}
                        dragOver={
                          dragItem?.type === 'account' &&
                          overAccountId === a.id &&
                          dragItem.id !== a.id
                        }
                        onSelect={() => onSelectAccount(a.id)}
                        onEdit={() => onEditAccount(a)}
                        onDragStart={(e) => {
                          e.stopPropagation()
                          e.dataTransfer.effectAllowed = 'move'
                          e.dataTransfer.setData('text/plain', `account:${a.id}`)
                          setDragItem({ type: 'account', id: a.id })
                        }}
                        onDragOver={(e) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setOverAccountId(a.id)
                          setOverGroupId(grp.id)
                        }}
                        onDrop={handleDropOnAccount(a)}
                        onDragEnd={clearDrag}
                      />
                    )
                  })
                ) : !collapsed ? (
                  <button
                    type="button"
                    onClick={() => onCreateAccountInGroup(grp.id)}
                    className={cn(
                      'no-drag flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed py-2.5 text-[11px] transition-colors',
                      isAccountHoveringThisGroup
                        ? 'border-[var(--a-accent)] bg-[var(--a-accent-soft)] font-medium text-[var(--a-accent)]'
                        : 'border-[var(--a-border)] text-[var(--a-subtle)] hover:border-[var(--a-border-strong)] hover:text-[var(--a-muted)]'
                    )}
                  >
                    <Plus className="size-3" />
                    {isAccountHoveringThisGroup ? '松手移入此分组' : '拖入空间到此组，或点此新建'}
                  </button>
                ) : null)}
            </div>
          )
        })}
      </div>

      {/* 底部操作区 */}
      <div
        className={cn(
          'flex shrink-0 gap-1.5 border-t border-[var(--a-border)] p-3',
          collapsed ? 'flex-col items-center' : 'items-center'
        )}
      >
        {!collapsed ? (
          <button
            type="button"
            onClick={() => onCreateAccountInGroup()}
            className="apple-pill-cta no-drag flex h-9 flex-1 items-center justify-center gap-1.5 text-xs font-medium"
          >
            <Plus className="size-3.5" strokeWidth={1.75} />
            新建空间
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onCreateAccountInGroup()}
            title="新建空间 (Ctrl+N)"
            className="apple-pill-cta no-drag flex size-9 items-center justify-center"
          >
            <Plus className="size-4" strokeWidth={1.75} />
          </button>
        )}

        {!collapsed && (
          <button
            type="button"
            onClick={onOpenImportExport}
            title="一键导入 / 导出配置（搬家箱）"
            className="no-drag flex size-9 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] text-[var(--a-muted)] transition-colors hover:border-[var(--a-border-strong)] hover:text-[var(--a-text)]"
          >
            <FileJson className="size-4" strokeWidth={1.75} />
          </button>
        )}

        <button
          type="button"
          onClick={toggleTheme}
          title={isDark ? '切换为银白浅色外观' : '切换为深空暗黑外观'}
          className="no-drag flex size-9 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] text-[var(--a-muted)] transition-colors hover:border-[var(--a-border-strong)] hover:text-[var(--a-text)]"
        >
          {isDark ? (
            <Sun className="size-4" strokeWidth={1.75} />
          ) : (
            <Moon className="size-4" strokeWidth={1.75} />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="偏好设置 (Ctrl+,)"
          className="no-drag flex size-9 items-center justify-center rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] text-[var(--a-muted)] transition-colors hover:border-[var(--a-border-strong)] hover:text-[var(--a-text)]"
        >
          <Settings className="size-4" strokeWidth={1.75} />
        </button>
      </div>
    </aside>
  )
}
