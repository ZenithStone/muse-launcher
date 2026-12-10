import {
  Bell,
  CalendarClock,
  Check,
  CheckCheck,
  CheckCircle2,
  Download,
  FileJson,
  FolderOpen,
  FolderPlus,
  Loader2,
  Moon,
  Search,
  ShieldCheck,
  Sparkles,
  StickyNote,
  Trash2,
  Upload,
  X
} from 'lucide-react'
import { useEffect, useState, type ChangeEvent } from 'react'
import { PRESET_COLORS, SAMPLE_IMPORT_BUNDLE, STICKY_STYLES } from '../mocks/museData'
import type {
  AccountGroup,
  AccountProfile,
  ActivityNotification,
  DownloadRecord,
  ExportBundle,
  LauncherSettings,
  StickyColor
} from '../types/muse'

function AppleModalShell({
  children,
  maxWidth = 'max-w-md',
  onBackdropClick
}: {
  children: React.ReactNode
  maxWidth?: string
  onBackdropClick?: () => void
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-sm"
      onClick={onBackdropClick}
    >
      <div
        className={`w-full ${maxWidth} max-h-[90vh] overflow-y-auto rounded-[22px] border`}
        style={{
          background: 'var(--a-surface)',
          borderColor: 'var(--a-border-strong)',
          boxShadow: 'var(--a-shadow-float)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}

/** V2 账号新建/编辑弹窗（含所属分组、彩色便利贴、到期日、额度标记、动静提醒开关） */
export function AccountFormModal({
  open,
  editing,
  groups,
  onClose,
  onCreateGroup,
  onSave
}: {
  open: boolean
  editing?: AccountProfile
  groups: AccountGroup[]
  onClose: () => void
  onCreateGroup: (name: string) => string
  onSave: (data: {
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
  }) => void
}) {
  const [name, setName] = useState('')
  const [groupId, setGroupId] = useState(groups[0]?.id ?? '')
  const [newGroupName, setNewGroupName] = useState('')
  const [addingGroup, setAddingGroup] = useState(false)
  const [email, setEmail] = useState('')
  const [plan, setPlan] = useState<AccountProfile['plan']>('Pro')
  const [color, setColor] = useState(PRESET_COLORS[0])
  const [stickyColor, setStickyColor] = useState<StickyColor>('amber')
  const [stickyNote, setStickyNote] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [quotaLabel, setQuotaLabel] = useState('')
  const [watchActivity, setWatchActivity] = useState(true)

  useEffect(() => {
    if (!open) return
    setName(editing?.name ?? '')
    setGroupId(editing?.groupId ?? groups[0]?.id ?? '')
    setAddingGroup(false)
    setNewGroupName('')
    setEmail(editing?.email ?? '')
    setPlan(editing?.plan ?? 'Pro')
    setColor(editing?.color ?? PRESET_COLORS[0])
    setStickyColor(editing?.stickyColor ?? 'amber')
    setStickyNote(editing?.stickyNote ?? '')
    setExpiresAt(editing?.expiresAt ?? '')
    setQuotaLabel(editing?.quotaLabel ?? '')
    setWatchActivity(editing?.watchActivity ?? true)
  }, [open, editing, groups])

  if (!open) return null

  return (
    <AppleModalShell maxWidth="max-w-lg" onBackdropClick={onClose}>
      <div
        className="flex items-center justify-between border-b px-6 py-4"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <h2 className="text-base font-semibold tracking-tight">
          {editing ? '编辑账号空间与便利贴' : '新建 Muse 独立空间'}
        </h2>
        <button type="button" onClick={onClose} style={{ color: 'var(--a-muted)' }}>
          <X className="size-4" strokeWidth={1.75} />
        </button>
      </div>

      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault()
          let finalGroupId = groupId
          if (addingGroup && newGroupName.trim()) {
            finalGroupId = onCreateGroup(newGroupName.trim())
          }
          onSave({
            name: name.trim() || '新建创作空间',
            groupId: finalGroupId || groups[0]?.id || 'grp-core',
            email: email.trim() || 'creator@muse.ai',
            plan,
            color,
            stickyColor,
            stickyNote: stickyNote.trim(),
            expiresAt: expiresAt || undefined,
            quotaLabel: quotaLabel.trim() || undefined,
            watchActivity
          })
          onClose()
        }}
      >
        {/* 基础信息 + 分组 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
              空间显示名称
            </label>
            <input
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：10 · 日本东京站 JP"
              className="h-9 w-full rounded-xl border px-3 text-xs outline-none"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
                所属分组
              </label>
              <button
                type="button"
                onClick={() => setAddingGroup((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium"
                style={{ color: 'var(--a-accent)' }}
              >
                <FolderPlus className="size-3" /> {addingGroup ? '选已有分组' : '新建分组'}
              </button>
            </div>
            {addingGroup ? (
              <input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="输入新分组名称…"
                className="h-9 w-full rounded-xl border px-3 text-xs outline-none"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-accent)' }}
              />
            ) : (
              <select
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="h-9 w-full rounded-xl border px-2.5 text-xs outline-none"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>

        {/* 邮箱 + 套餐 + 到期日 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
              标识邮箱（不存密码）
            </label>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="studio@muse.ai"
              className="h-9 w-full rounded-xl border px-3 text-xs outline-none"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
              会员到期日（临期预警）
            </label>
            <input
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
              className="h-9 w-full rounded-xl border px-2.5 text-xs outline-none"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
              套餐与额度标记
            </label>
            <div className="flex gap-1.5">
              <select
                value={plan}
                onChange={(e) => setPlan(e.target.value as AccountProfile['plan'])}
                className="h-9 w-20 shrink-0 rounded-xl border px-1.5 text-xs outline-none"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              >
                <option value="Team">Team</option>
                <option value="Pro">Pro</option>
                <option value="Starter">Starter</option>
              </select>
              <input
                value={quotaLabel}
                onChange={(e) => setQuotaLabel(e.target.value)}
                placeholder="如：存储 45%"
                className="h-9 min-w-0 flex-1 rounded-xl border px-2.5 text-xs outline-none"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
              />
            </div>
          </div>
        </div>

        {/* 房间门上的彩色便利贴 */}
        <div
          className="space-y-2.5 rounded-2xl border p-3.5"
          style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <StickyNote className="size-3.5" strokeWidth={1.75} />
              彩色便利贴（贴在账号卡片与页面顶栏）
            </span>
            <div className="flex items-center gap-1.5">
              {(Object.keys(STICKY_STYLES) as StickyColor[]).map((sc) => (
                <button
                  key={sc}
                  type="button"
                  title={STICKY_STYLES[sc].label}
                  onClick={() => setStickyColor(sc)}
                  className="flex size-5 items-center justify-center rounded-full border transition-transform hover:scale-110"
                  style={{
                    background: sc === 'none' ? 'transparent' : STICKY_STYLES[sc].dot,
                    borderColor: stickyColor === sc ? 'var(--a-text)' : 'var(--a-border-strong)'
                  }}
                >
                  {stickyColor === sc && (
                    <Check
                      className={`size-3 ${sc === 'none' ? '' : 'text-white'}`}
                      strokeWidth={2.4}
                    />
                  )}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={stickyNote}
            onChange={(e) => setStickyNote(e.target.value)}
            placeholder="写一句贴在门上的提醒，例如：客户审片密码 SH2026 / 发布会前勿删草稿…"
            className="w-full resize-none rounded-xl border px-3 py-2 text-xs outline-none"
            style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
          />
        </div>

        {/* 主题色标 + 网页动静提醒开关 */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: 'var(--a-muted)' }}>
              头像色
            </span>
            {PRESET_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className="flex size-5 items-center justify-center rounded-full transition-transform hover:scale-110"
                style={{
                  background: c,
                  outline: color === c ? '2px solid var(--a-text)' : 'none',
                  outlineOffset: '2px'
                }}
              >
                {color === c && <Check className="size-3 text-white" strokeWidth={2.4} />}
              </button>
            ))}
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium">
            <input
              type="checkbox"
              checked={watchActivity}
              onChange={(e) => setWatchActivity(e.target.checked)}
              className="accent-indigo-600"
            />
            开启后台任务/动静提醒
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-full border px-4 text-xs font-medium"
            style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
          >
            取消
          </button>
          <button type="submit" className="apple-pill-cta h-9 px-5 text-xs font-medium">
            {editing ? '保存配置' : '创建独立空间'}
          </button>
        </div>
      </form>
    </AppleModalShell>
  )
}

/** 账号配置一键导入 / 导出（搬家手提箱，严禁包含 Cookie 与密码） */
export function ImportExportModal({
  open,
  groups,
  accounts,
  settings,
  onClose,
  onApplyImport
}: {
  open: boolean
  groups: AccountGroup[]
  accounts: AccountProfile[]
  settings: LauncherSettings
  onClose: () => void
  onApplyImport: (bundle: ExportBundle) => void
}) {
  const [tab, setTab] = useState<'export' | 'import'>('export')
  const [includeSticky, setIncludeSticky] = useState(true)
  const [includeSettings, setIncludeSettings] = useState(true)
  const [stagedBundle, setStagedBundle] = useState<ExportBundle | null>(null)
  const [parseError, setParseError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setStagedBundle(null)
    setParseError(null)
  }, [open])

  if (!open) return null

  const buildExport = (): ExportBundle => ({
    schemaVersion: '2.0',
    exportedAt: new Date().toISOString(),
    containsCredentials: false,
    groups,
    accounts: accounts.map((a) => ({
      name: a.name,
      groupId: a.groupId,
      email: a.email,
      plan: a.plan,
      color: a.color,
      stickyColor: includeSticky ? a.stickyColor : 'none',
      stickyNote: includeSticky ? a.stickyNote : '',
      expiresAt: includeSticky ? a.expiresAt : undefined,
      quotaLabel: includeSticky ? a.quotaLabel : undefined,
      watchActivity: a.watchActivity
    })),
    settings: includeSettings
      ? {
          autoSleepMinutes: settings.autoSleepMinutes,
          skipSleepWhenBusy: settings.skipSleepWhenBusy,
          enableActivityAlerts: settings.enableActivityAlerts,
          expiryWarnDays: settings.expiryWarnDays
        }
      : {
          autoSleepMinutes: 30,
          skipSleepWhenBusy: true,
          enableActivityAlerts: true,
          expiryWarnDays: 7
        }
  })

  const handleDownloadJson = (): void => {
    const json = JSON.stringify(buildExport(), null, 2)
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `muse-launcher-backup-2026-12-10.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>): void => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ExportBundle
        if (!Array.isArray(parsed.accounts)) throw new Error('缺少 accounts 字段')
        setStagedBundle(parsed)
        setParseError(null)
      } catch {
        setParseError('文件格式无效，请选择本应用导出的 JSON 配置文件')
      }
    }
    reader.readAsText(file)
  }

  // 计算导入差异预览
  const existingNames = new Set(accounts.map((a) => a.name))
  const existingGroupIds = new Set(groups.map((g) => g.id))
  const newAccountsCount = stagedBundle
    ? stagedBundle.accounts.filter((a) => !existingNames.has(a.name)).length
    : 0
  const mergeAccountsCount = stagedBundle
    ? stagedBundle.accounts.filter((a) => existingNames.has(a.name)).length
    : 0
  const newGroupsCount = stagedBundle
    ? stagedBundle.groups.filter((g) => !existingGroupIds.has(g.id)).length
    : 0

  return (
    <AppleModalShell maxWidth="max-w-lg" onBackdropClick={onClose}>
      <div
        className="flex items-center justify-between border-b px-6 py-4"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <div className="flex items-center gap-2">
          <FileJson className="size-4" style={{ color: 'var(--a-accent)' }} />
          <h2 className="text-base font-semibold tracking-tight">账号配置一键搬家（导入 / 导出）</h2>
        </div>
        <button type="button" onClick={onClose} style={{ color: 'var(--a-muted)' }}>
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-4 p-6 text-xs">
        {/* 顶部安全声明 */}
        <div
          className="flex items-start gap-2.5 rounded-2xl border p-3.5"
          style={{
            background: 'var(--a-accent-soft)',
            borderColor: 'var(--a-border)'
          }}
        >
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" strokeWidth={1.75} />
          <div className="leading-relaxed">
            <span className="font-semibold">安全搬家设计（不含钥匙）：</span>
            配置文件只打包账号名字、分组、彩色便利贴、到期日和休眠设置，
            <strong>绝不包含密码与 Cookie 登录态</strong>。发给另一台电脑也不用担心泄露账号。
          </div>
        </div>

        {/* 导出 / 导入切换胶囊 */}
        <div
          className="grid grid-cols-2 gap-1 rounded-full p-1"
          style={{ background: 'var(--a-surface-subtle)' }}
        >
          <button
            type="button"
            onClick={() => setTab('export')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full font-medium transition-all"
            style={{
              background: tab === 'export' ? 'var(--a-surface)' : 'transparent',
              boxShadow: tab === 'export' ? 'var(--a-shadow-card)' : 'none'
            }}
          >
            <Download className="size-3.5" /> 导出配置文件
          </button>
          <button
            type="button"
            onClick={() => setTab('import')}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-full font-medium transition-all"
            style={{
              background: tab === 'import' ? 'var(--a-surface)' : 'transparent',
              boxShadow: tab === 'import' ? 'var(--a-shadow-card)' : 'none'
            }}
          >
            <Upload className="size-3.5" /> 导入配置文件
          </button>
        </div>

        {tab === 'export' ? (
          <div className="space-y-3">
            <div
              className="space-y-2.5 rounded-2xl border p-4"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">账号与分组目录</span>
                <span className="tabular-nums font-mono" style={{ color: 'var(--a-muted)' }}>
                  {groups.length} 分组 · {accounts.length} 账号
                </span>
              </div>
              <label className="flex cursor-pointer items-center justify-between pt-1">
                <span>包含彩色便利贴、会员到期日与额度标记</span>
                <input
                  type="checkbox"
                  checked={includeSticky}
                  onChange={(e) => setIncludeSticky(e.target.checked)}
                  className="accent-indigo-600"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between">
                <span>包含闲置自动休眠与到期预警规则</span>
                <input
                  type="checkbox"
                  checked={includeSettings}
                  onChange={(e) => setIncludeSettings(e.target.checked)}
                  className="accent-indigo-600"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-full border px-4 font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                关闭
              </button>
              <button
                type="button"
                onClick={handleDownloadJson}
                className="apple-pill-cta inline-flex h-9 items-center gap-1.5 px-5 font-medium"
              >
                <Download className="size-3.5" /> 生成并下载 .json 文件
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed p-5 text-center"
              style={{ borderColor: 'var(--a-border-strong)', background: 'var(--a-surface-subtle)' }}
            >
              <Upload className="size-5" style={{ color: 'var(--a-muted)' }} />
              <div className="font-medium">选择此前导出的 muse-launcher-backup.json</div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <label
                  className="cursor-pointer rounded-full border px-3.5 py-1.5 font-medium transition-opacity hover:opacity-80"
                  style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
                >
                  选择本地文件…
                  <input type="file" accept=".json" className="hidden" onChange={handleFileChange} />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStagedBundle(SAMPLE_IMPORT_BUNDLE)
                    setParseError(null)
                  }}
                  className="inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-medium"
                  style={{ background: 'var(--a-accent-soft)', color: 'var(--a-accent)' }}
                >
                  <Sparkles className="size-3" /> 载入演示搬家包（快速体验）
                </button>
              </div>
            </div>

            {parseError && <div className="text-red-500">{parseError}</div>}

            {stagedBundle && (
              <div
                className="space-y-2 rounded-2xl border p-4"
                style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-accent)' }}
              >
                <div className="font-semibold">合并预览（不会覆盖你本机已登录的 Cookie）：</div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl p-2" style={{ background: 'var(--a-surface)' }}>
                    <div className="tabular-nums text-base font-bold text-emerald-500">
                      +{newGroupsCount}
                    </div>
                    <div style={{ color: 'var(--a-muted)' }}>新增分组</div>
                  </div>
                  <div className="rounded-xl p-2" style={{ background: 'var(--a-surface)' }}>
                    <div className="tabular-nums text-base font-bold text-indigo-500">
                      +{newAccountsCount}
                    </div>
                    <div style={{ color: 'var(--a-muted)' }}>新增账号空间</div>
                  </div>
                  <div className="rounded-xl p-2" style={{ background: 'var(--a-surface)' }}>
                    <div className="tabular-nums text-base font-bold text-amber-500">
                      ↻{mergeAccountsCount}
                    </div>
                    <div style={{ color: 'var(--a-muted)' }}>同步更新便签</div>
                  </div>
                </div>
                <div className="space-y-1 pt-1">
                  {stagedBundle.accounts.map((a) => (
                    <div
                      key={a.name}
                      className="flex items-center justify-between text-[11px]"
                      style={{ color: 'var(--a-muted)' }}
                    >
                      <span className="truncate">
                        {existingNames.has(a.name) ? '↻ 更新：' : '+ 新增：'}
                        {a.name}
                      </span>
                      <span className="shrink-0 font-mono">{a.expiresAt ?? '无到期日'}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-full border px-4 font-medium"
                style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
              >
                取消
              </button>
              <button
                type="button"
                disabled={!stagedBundle}
                onClick={() => {
                  if (!stagedBundle) return
                  onApplyImport(stagedBundle)
                  onClose()
                }}
                className="apple-pill-cta h-9 px-5 font-medium disabled:opacity-35"
              >
                确认合并导入
              </button>
            </div>
          </div>
        )}
      </div>
    </AppleModalShell>
  )
}

/** 网页动静与任务完成通知抽屉 */
export function ActivityDrawer({
  open,
  items,
  onClose,
  onClickItem,
  onMarkAllRead,
  onSimulateEvent
}: {
  open: boolean
  items: ActivityNotification[]
  onClose: () => void
  onClickItem: (item: ActivityNotification) => void
  onMarkAllRead: () => void
  onSimulateEvent: () => void
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/25 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-96 max-w-full flex-col overflow-hidden rounded-[22px] border"
        style={{
          background: 'var(--a-surface)',
          borderColor: 'var(--a-border-strong)',
          boxShadow: 'var(--a-shadow-float)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <div>
            <div className="text-sm font-semibold tracking-tight">任务完成与网页动静提醒</div>
            <div className="mt-0.5 text-[11px]" style={{ color: 'var(--a-muted)' }}>
              监控后台账号标题变化、任务完成与到期预警
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onMarkAllRead}
              title="全部标为已读"
              className="rounded-full p-1.5"
              style={{ color: 'var(--a-muted)' }}
            >
              <CheckCheck className="size-4" />
            </button>
            <button type="button" onClick={onClose} className="rounded-full p-1.5" style={{ color: 'var(--a-muted)' }}>
              <X className="size-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
          {items.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => onClickItem(n)}
              className="w-full rounded-2xl border p-3.5 text-left transition-colors"
              style={{
                background: n.read ? 'var(--a-surface-subtle)' : 'var(--a-accent-soft)',
                borderColor: n.read ? 'var(--a-border)' : 'var(--a-accent)'
              }}
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <span className="size-2 rounded-full" style={{ background: n.accountColor }} />
                  {n.accountName}
                </span>
                <span style={{ color: 'var(--a-subtle)' }}>{n.time}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1.5 text-xs font-semibold">
                {n.kind === 'expiry' ? (
                  <CalendarClock className="size-3.5 shrink-0 text-amber-500" />
                ) : (
                  <Bell className="size-3.5 shrink-0" style={{ color: 'var(--a-accent)' }} />
                )}
                {n.title}
              </div>
              <div className="mt-1 text-[11px] leading-relaxed" style={{ color: 'var(--a-muted)' }}>
                {n.detail}
              </div>
            </button>
          ))}
        </div>

        <div className="border-t p-4" style={{ borderColor: 'var(--a-border)' }}>
          <button
            type="button"
            onClick={onSimulateEvent}
            className="apple-pill-cta flex h-9 w-full items-center justify-center gap-1.5 text-xs font-medium"
          >
            <Bell className="size-3.5" /> 模拟后台账号任务完成（测试提醒）
          </button>
        </div>
      </div>
    </div>
  )
}

/** 删除确认弹窗 */
export function DeleteConfirmModal({
  account,
  onClose,
  onConfirm
}: {
  account?: AccountProfile
  onClose: () => void
  onConfirm: (clearCookies: boolean) => void
}) {
  const [clearCookies, setClearCookies] = useState(true)
  if (!account) return null

  return (
    <AppleModalShell maxWidth="max-w-sm" onBackdropClick={onClose}>
      <div className="p-6">
        <div className="flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-full bg-red-500/10 text-red-500">
            <Trash2 className="size-4" strokeWidth={1.75} />
          </div>
          <h2 className="text-base font-semibold tracking-tight">移除「{account.name}」？</h2>
        </div>
        <p className="mt-2.5 text-xs leading-relaxed" style={{ color: 'var(--a-muted)' }}>
          移除后将关闭该会话视图；此前已分流下载到本地的视频素材会完整保留。
        </p>
        <label
          className="mt-4 flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-xs"
          style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
        >
          <span className="font-medium">同时清空本地登录 Cookie 与缓存</span>
          <input
            type="checkbox"
            checked={clearCookies}
            onChange={(e) => setClearCookies(e.target.checked)}
            className="accent-indigo-600"
          />
        </label>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-full border px-4 text-xs font-medium"
            style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
          >
            取消
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm(clearCookies)
              onClose()
            }}
            className="h-9 rounded-full bg-red-600 px-4 text-xs font-medium text-white hover:bg-red-500"
          >
            确认移除
          </button>
        </div>
      </div>
    </AppleModalShell>
  )
}

/** Apple Spotlight 风格快速切换面板 (Ctrl+K) */
export function CommandPaletteModal({
  open,
  accounts,
  onClose,
  onSelectAccount,
  onNewAccount
}: {
  open: boolean
  accounts: AccountProfile[]
  onClose: () => void
  onSelectAccount: (id: string) => void
  onNewAccount: () => void
}) {
  const [q, setQ] = useState('')
  useEffect(() => {
    if (open) setQ('')
  }, [open])
  if (!open) return null

  const matched = accounts.filter(
    (a) =>
      a.name.toLowerCase().includes(q.toLowerCase()) ||
      a.email.toLowerCase().includes(q.toLowerCase()) ||
      a.stickyNote.toLowerCase().includes(q.toLowerCase())
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/30 pt-24 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="apple-glass w-full max-w-lg overflow-hidden rounded-[22px]"
        style={{ boxShadow: 'var(--a-shadow-float)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 border-b px-5 py-3.5"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <Search className="size-4" strokeWidth={1.75} style={{ color: 'var(--a-muted)' }} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Spotlight 搜索账号名称、邮箱或彩色便利贴关键词…"
            className="w-full bg-transparent text-sm outline-none"
          />
          <kbd
            className="rounded-full border px-2 py-0.5 font-mono text-[10px]"
            style={{ borderColor: 'var(--a-border)', color: 'var(--a-muted)' }}
          >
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
              className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-xs transition-colors"
              onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--a-hover)')}
              onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-xs font-semibold text-white"
                  style={{ background: acc.color }}
                >
                  {Array.from(acc.name)[0]}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{acc.name}</div>
                  <div className="truncate text-[11px]" style={{ color: 'var(--a-muted)' }}>
                    {acc.stickyNote || acc.email}
                  </div>
                </div>
              </div>
              {idx < 9 && (
                <kbd className="font-mono text-[11px]" style={{ color: 'var(--a-subtle)' }}>
                  Ctrl+{idx + 1}
                </kbd>
              )}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              onClose()
              onNewAccount()
            }}
            className="mt-1 flex w-full items-center justify-between border-t px-3.5 pt-2.5 pb-1 text-left text-xs font-medium"
            style={{ borderColor: 'var(--a-border)', color: 'var(--a-accent)' }}
          >
            <span>+ 新建独立 Muse 账号空间…</span>
            <kbd className="font-mono text-[11px]">Ctrl+N</kbd>
          </button>
        </div>
      </div>
    </div>
  )
}

/** 悬浮毛玻璃下载分流归档抽屉 */
export function DownloadsDrawer({
  open,
  records,
  settings,
  onClose
}: {
  open: boolean
  records: DownloadRecord[]
  settings: LauncherSettings
  onClose: () => void
}) {
  if (!open) return null
  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/25 p-3 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex h-full w-96 max-w-full flex-col overflow-hidden rounded-[22px] border"
        style={{
          background: 'var(--a-surface)',
          borderColor: 'var(--a-border-strong)',
          boxShadow: 'var(--a-shadow-float)'
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--a-border)' }}
        >
          <div>
            <div className="text-sm font-semibold tracking-tight">下载智能分流中心</div>
            <div className="mt-0.5 font-mono text-[11px]" style={{ color: 'var(--a-muted)' }}>
              {settings.downloadRoot}\账号名\日期\
            </div>
          </div>
          <button type="button" onClick={onClose} style={{ color: 'var(--a-muted)' }}>
            <X className="size-4" />
          </button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {records.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border p-3.5"
              style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium">
                  <span className="size-2 rounded-full" style={{ background: r.accountColor }} />
                  {r.accountName}
                </span>
                <span className="tabular-nums font-mono text-[11px]" style={{ color: 'var(--a-muted)' }}>
                  {r.size}
                </span>
              </div>
              <div className="mt-1.5 truncate text-xs font-semibold">{r.filename}</div>
              <div
                className="mt-1 flex items-center gap-1 truncate font-mono text-[11px]"
                style={{ color: 'var(--a-subtle)' }}
              >
                <FolderOpen className="size-3 shrink-0" />
                <span className="truncate">{r.targetDir}</span>
              </div>
              {r.status === 'downloading' ? (
                <div className="mt-2.5 space-y-1">
                  <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: 'var(--a-border)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${r.progress}%`, background: 'var(--a-accent)' }}
                    />
                  </div>
                  <div className="flex justify-between text-[11px]" style={{ color: 'var(--a-muted)' }}>
                    <span className="inline-flex items-center gap-1">
                      <Loader2 className="size-3 animate-spin" /> {r.time}
                    </span>
                    <span className="tabular-nums font-mono">{r.progress}%</span>
                  </div>
                </div>
              ) : (
                <div className="mt-2 flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                  <CheckCircle2 className="size-3.5" /> {r.time}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** V2 偏好设置弹窗（含闲置自动休眠策略、动静提醒开关、到期预警天数、搬家入口） */
export function SettingsModal({
  open,
  settings,
  onChange,
  onOpenImportExport,
  onClose
}: {
  open: boolean
  settings: LauncherSettings
  onChange: (patch: Partial<LauncherSettings>) => void
  onOpenImportExport: () => void
  onClose: () => void
}) {
  if (!open) return null
  return (
    <AppleModalShell maxWidth="max-w-lg" onBackdropClick={onClose}>
      <div
        className="flex items-center justify-between border-b px-6 py-4"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <h2 className="text-base font-semibold tracking-tight">V2 工作台偏好设置</h2>
        <button type="button" onClick={onClose} style={{ color: 'var(--a-muted)' }}>
          <X className="size-4" />
        </button>
      </div>

      <div className="space-y-4 p-6 text-xs">
        {/* 闲置自动休眠策略 */}
        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
              <Moon className="size-4" style={{ color: 'var(--a-accent)' }} />
              闲置自动休眠（自动省内存）
            </span>
            <select
              value={settings.autoSleepMinutes}
              onChange={(e) => onChange({ autoSleepMinutes: Number(e.target.value) })}
              className="h-8 rounded-full border px-3 text-xs font-medium outline-none"
              style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
            >
              <option value={0}>关闭自动休眠</option>
              <option value={15}>闲置 15 分钟</option>
              <option value={30}>闲置 30 分钟（推荐）</option>
              <option value={60}>闲置 60 分钟</option>
            </select>
          </div>
          <label className="flex cursor-pointer items-center justify-between">
            <span style={{ color: 'var(--a-muted)' }}>
              正在后台下载或有活跃任务时，自动跳过休眠
            </span>
            <input
              type="checkbox"
              checked={settings.skipSleepWhenBusy}
              onChange={(e) => onChange({ skipSleepWhenBusy: e.target.checked })}
              className="accent-indigo-600"
            />
          </label>
        </div>

        {/* 动静提醒与到期预警 */}
        <div
          className="space-y-3 rounded-2xl border p-4"
          style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
        >
          <label className="flex cursor-pointer items-center justify-between">
            <div>
              <div className="text-sm font-semibold">任务完成 / 网页动静提醒</div>
              <div className="mt-0.5" style={{ color: 'var(--a-muted)' }}>
                后台账号网页标题变化或导出完成时发系统通知并亮灯
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.enableActivityAlerts}
              onChange={(e) => onChange({ enableActivityAlerts: e.target.checked })}
              className="accent-indigo-600"
            />
          </label>

          <div
            className="flex items-center justify-between border-t pt-3"
            style={{ borderColor: 'var(--a-border)' }}
          >
            <span>会员到期提前预警天数</span>
            <select
              value={settings.expiryWarnDays}
              onChange={(e) => onChange({ expiryWarnDays: Number(e.target.value) })}
              className="h-8 rounded-full border px-3 text-xs font-medium outline-none"
              style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border)' }}
            >
              <option value={3}>提前 3 天提醒</option>
              <option value={7}>提前 7 天提醒（推荐）</option>
              <option value={15}>提前 15 天提醒</option>
              <option value={30}>提前 30 天提醒</option>
            </select>
          </div>
        </div>

        {/* 一键搬家入口 */}
        <div
          className="flex items-center justify-between rounded-2xl border p-4"
          style={{ background: 'var(--a-surface-subtle)', borderColor: 'var(--a-border)' }}
        >
          <div>
            <div className="text-sm font-semibold">账号配置一键导入 / 导出</div>
            <div className="mt-0.5" style={{ color: 'var(--a-muted)' }}>
              导出分组、彩色便利贴与到期日（不含密码与 Cookie）
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              onClose()
              onOpenImportExport()
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 font-medium"
            style={{ background: 'var(--a-surface)', borderColor: 'var(--a-border-strong)' }}
          >
            <FileJson className="size-3.5" /> 打开搬家箱
          </button>
        </div>
      </div>

      <div
        className="flex justify-end border-t px-6 py-4"
        style={{ borderColor: 'var(--a-border)' }}
      >
        <button type="button" onClick={onClose} className="apple-pill-cta h-9 px-5 text-xs font-medium">
          完成
        </button>
      </div>
    </AppleModalShell>
  )
}
