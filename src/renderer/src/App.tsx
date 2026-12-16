import { useEffect, useState } from 'react'
import type { Account, AccountGroup } from '@shared/types'
import { AccountDialog } from '@/components/AccountDialog'
import { ActivityDrawer } from '@/components/ActivityDrawer'
import { BentoOverview } from '@/components/BentoOverview'
import { ContentViewport } from '@/components/ContentViewport'
import { DeleteAccountDialog } from '@/components/DeleteAccountDialog'
import { DownloadsDrawer } from '@/components/DownloadsDrawer'
import { DetachedPlaceholder, EmptyState, PickHint } from '@/components/EmptyState'
import { FullscreenTopBar } from '@/components/FullscreenTopBar'
import { GridMonitorStage } from '@/components/GridMonitorStage'
import { DeleteGroupDialog, GroupDialog } from '@/components/GroupDialog'
import { ImportExportDialog } from '@/components/ImportExportDialog'
import { SettingsDialog } from '@/components/SettingsDialog'
import { Sidebar, type MainMode } from '@/components/Sidebar'
import { SpotlightModal } from '@/components/SpotlightModal'
import { ExpiryBadge, StickyNoteCard } from '@/components/StickyBadges'
import { Toolbar } from '@/components/Toolbar'
import { useModalViewGuard } from '@/hooks/useModalViewGuard'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'

/** 主窗口：Apple 悬浮毛玻璃分组空间坞 + 胶囊导航 + 圆角主舞台（专注舞台 / 分屏墙 / Bento 便签总览） */
export default function App() {
  const { accounts, activeId, settings } = useAccounts()
  const states = useViews((s) => s.states)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === '1')
  const [mainMode, setMainMode] = useState<MainMode>('single')
  const [activeGroupId, setActiveGroupId] = useState<string>('all')
  const [fullscreenState, setFullscreenState] = useState({ immersive: false, native: false })
  const isFullscreen = fullscreenState.immersive
  const isNativeFullscreen = fullscreenState.native

  const [accountDialog, setAccountDialog] = useState<{
    open: boolean
    editing?: Account
    defaultGroupId?: string
  }>({ open: false })
  const [groupDialog, setGroupDialog] = useState<{ open: boolean; editing?: AccountGroup }>({
    open: false
  })
  const [deleting, setDeleting] = useState<Account>()
  const [deletingGroup, setDeletingGroup] = useState<AccountGroup>()
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [spotlightOpen, setSpotlightOpen] = useState(false)
  const [downloadsOpen, setDownloadsOpen] = useState(false)
  const [activityOpen, setActivityOpen] = useState(false)
  const [importExportOpen, setImportExportOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  // 处于 Bento 便签总览时隐藏原生 WebContentsView，露出 Bento 网格
  useModalViewGuard(mainMode === 'bento' && accounts.length > 0)

  const active = accounts.find((a) => a.id === activeId)
  const activeState = activeId ? states[activeId] : undefined
  const theme = settings?.theme ?? 'light'
  const warnDays = settings?.expiryWarnDays ?? 7

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', collapsed ? '1' : '0')
  }, [collapsed])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 3200)
    return () => clearTimeout(t)
  }, [toast])

  // 右键菜单 / 分组右键菜单 / 快捷键触发的动作
  useEffect(() => {
    const offMenu = api.accounts.onMenuAction(({ action, accountId }) => {
      const acc = useAccounts.getState().accounts.find((a) => a.id === accountId)
      if (!acc) return
      if (action === 'edit') setAccountDialog({ open: true, editing: acc })
      else if (action === 'delete') setDeleting(acc)
    })
    const offGrpMenu = api.groups.onMenuAction(({ action, groupId }) => {
      const grp = useAccounts.getState().groups.find((g) => g.id === groupId)
      if (!grp) return
      if (action === 'edit') setGroupDialog({ open: true, editing: grp })
      else if (action === 'delete') setDeletingGroup(grp)
      else if (action === 'newAccount') setAccountDialog({ open: true, defaultGroupId: groupId })
      else if (action === 'openGrid') {
        setActiveGroupId(groupId)
        setMainMode('grid')
      } else if (action === 'focusGroupOnly') {
        setActiveGroupId(groupId)
        setMainMode('grid')
        void api.view.focusGroupOnly(groupId).then((r) => {
          setToast(`已聚焦「${grp.name}」：唤醒 ${r.woke} 个，休眠其他组 ${r.slept} 个`)
        })
      }
    })
    const offKey = api.onShortcut((e) => {
      if (e.type === 'new-account') setAccountDialog({ open: true })
      else if (e.type === 'settings') setSettingsOpen(true)
      else if (e.type === 'spotlight') setSpotlightOpen((v) => !v)
      else if (e.type === 'switch' || e.type === 'focus-account') setMainMode('single')
    })
    const offFs = api.window.onFullscreenChanged((fs) => setFullscreenState(fs))
    return () => {
      offMenu()
      offGrpMenu()
      offKey()
      offFs()
    }
  }, [])

  const openCreateAccount = (defaultGroupId?: string): void =>
    setAccountDialog({ open: true, defaultGroupId })

  const enterAccount = (id: string): void => {
    setMainMode('single')
    api.view.activate(id)
  }

  const openGroupGrid = (groupId: string): void => {
    setActiveGroupId(groupId)
    setMainMode('grid')
  }

  const showStickyStrip =
    !isFullscreen &&
    mainMode === 'single' &&
    !!active &&
    !activeState?.detached &&
    (((active.stickyNote || active.note) && active.stickyColor !== 'none') || !!active.expiresAt)

  const fullscreenTitle =
    mainMode === 'grid'
      ? '同屏分屏监控墙'
      : mainMode === 'bento'
        ? 'Bento 便签总览'
        : (active?.name ?? 'Muse 多账号启动器')

  return (
    <div className={`flex h-full bg-[var(--a-backdrop)] ${isFullscreen ? '' : 'gap-2.5'}`}>
      {!isFullscreen && (
        <Sidebar
          collapsed={collapsed}
          nativeFullscreen={isNativeFullscreen}
          mainMode={accounts.length > 0 ? mainMode : 'single'}
          activeGroupId={activeGroupId}
          onSelectMode={(m) => {
            setMainMode(m)
            if (m === 'single' && !active && accounts[0]) api.view.activate(accounts[0].id)
          }}
          onOpenGroupGrid={openGroupGrid}
          onSelectAccount={enterAccount}
          onEditAccount={(acc) => setAccountDialog({ open: true, editing: acc })}
          onCreateGroup={() => setGroupDialog({ open: true })}
          onEditGroup={(grp) => setGroupDialog({ open: true, editing: grp })}
          onCreateAccountInGroup={openCreateAccount}
          onOpenSpotlight={() => setSpotlightOpen(true)}
          onOpenImportExport={() => setImportExportOpen(true)}
          onToggleCollapsed={() => setCollapsed((v) => !v)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      )}

      <main className={`flex min-w-0 flex-1 flex-col ${isFullscreen ? '' : 'mr-2.5 mb-2.5'}`}>
        {isFullscreen ? (
          <FullscreenTopBar
            title={fullscreenTitle}
            mainMode={accounts.length > 0 ? mainMode : 'single'}
            onSelectMainMode={(m) => {
              setMainMode(m)
              if (m === 'single' && !active && accounts[0]) api.view.activate(accounts[0].id)
            }}
            onOpenSpotlight={() => setSpotlightOpen(true)}
          />
        ) : (
          <Toolbar
            account={active}
            state={activeState}
            mode="main"
            mainMode={accounts.length > 0 ? mainMode : 'single'}
            onSelectMainMode={(m) => {
              setMainMode(m)
              if (m === 'single' && !active && accounts[0]) api.view.activate(accounts[0].id)
            }}
            onOpenDownloads={() => setDownloadsOpen(true)}
            onOpenActivity={() => setActivityOpen(true)}
          />
        )}

        {/* 单页专注舞台上方彩色便利贴与到期提醒条 */}
        {showStickyStrip && active && (
          <div
            onClick={() => setAccountDialog({ open: true, editing: active })}
            title="点击修改便利贴与到期提醒"
            className="mb-2 flex cursor-pointer items-center justify-between gap-2 transition-opacity hover:opacity-90"
          >
            <div className="min-w-0 flex-1">
              <StickyNoteCard account={active} theme={theme} compact />
            </div>
            <ExpiryBadge expiresAt={active.expiresAt} warnDays={warnDays} />
          </div>
        )}

        {accounts.length > 0 && mainMode === 'grid' ? (
          <div
            className={
              isFullscreen
                ? 'relative min-h-0 flex-1 overflow-hidden bg-[var(--a-surface)]'
                : 'relative min-h-0 flex-1 overflow-hidden rounded-[18px] border border-[var(--a-border)] bg-[var(--a-surface)] shadow-[var(--a-shadow-card)]'
            }
          >
            <GridMonitorStage
              activeGroupId={activeGroupId}
              isFullscreen={isFullscreen}
              onSelectGroup={setActiveGroupId}
              onEnterAccount={enterAccount}
              onToast={setToast}
            />
          </div>
        ) : (
          <ContentViewport fullscreen={isFullscreen}>
            {accounts.length === 0 ? (
              <EmptyState onCreate={() => openCreateAccount()} />
            ) : mainMode === 'bento' ? (
              <BentoOverview
                activeGroupId={activeGroupId}
                onSelectGroup={setActiveGroupId}
                onEnterAccount={enterAccount}
                onEditAccount={(acc) => setAccountDialog({ open: true, editing: acc })}
                onCreate={() => openCreateAccount()}
                onCreateGroup={() => setGroupDialog({ open: true })}
                onOpenDownloads={() => setDownloadsOpen(true)}
                onOpenGrid={() => setMainMode('grid')}
                onToast={setToast}
              />
            ) : !active ? (
              <PickHint />
            ) : activeState?.detached ? (
              <DetachedPlaceholder account={active} state={activeState} />
            ) : null}
          </ContentViewport>
        )}
      </main>

      {/* 顶部居中动态岛 Toast */}
      {toast && (
        <div
          className="animate-fade-in fixed top-14 left-1/2 z-50 -translate-x-1/2 rounded-full px-5 py-2 text-xs font-medium shadow-xl"
          style={{ background: 'var(--a-hero-dark)', color: 'var(--a-hero-dark-fg)' }}
        >
          {toast}
        </div>
      )}

      <AccountDialog
        open={accountDialog.open}
        editing={accountDialog.editing}
        defaultGroupId={accountDialog.defaultGroupId}
        onOpenChange={(open) => setAccountDialog((s) => ({ ...s, open }))}
        onCreated={() => setMainMode('single')}
      />
      <GroupDialog
        open={groupDialog.open}
        editing={groupDialog.editing}
        onOpenChange={(open) => setGroupDialog((s) => ({ ...s, open }))}
        onToast={setToast}
      />
      <DeleteAccountDialog account={deleting} onClose={() => setDeleting(undefined)} />
      <DeleteGroupDialog
        group={deletingGroup}
        onClose={() => setDeletingGroup(undefined)}
        onToast={setToast}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onOpenImportExport={() => setImportExportOpen(true)}
        onEditGroup={(g) => setGroupDialog({ open: true, editing: g })}
        onDeleteGroup={(g) => setDeletingGroup(g)}
      />
      <ImportExportDialog
        open={importExportOpen}
        onOpenChange={setImportExportOpen}
        onToast={setToast}
      />
      <SpotlightModal
        open={spotlightOpen}
        onClose={() => setSpotlightOpen(false)}
        onSelectAccount={enterAccount}
        onSelectOverview={() => setMainMode('bento')}
        onSelectGrid={() => setMainMode('grid')}
        onNewAccount={() => openCreateAccount()}
      />
      <DownloadsDrawer open={downloadsOpen} onClose={() => setDownloadsOpen(false)} />
      <ActivityDrawer
        open={activityOpen}
        onClose={() => setActivityOpen(false)}
        onEnterAccount={enterAccount}
      />
    </div>
  )
}
