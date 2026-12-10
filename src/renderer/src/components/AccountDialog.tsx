import { Check, FolderPlus, StickyNote } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ACCOUNT_COLORS, STICKY_STYLES } from '@shared/constants'
import type { Account, StickyColor } from '@shared/types'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAccounts } from '@/store/accounts'
import { AccountAvatar } from './AccountAvatar'
import { Button } from './ui/button'
import { Modal } from './ui/dialog'
import { Input, Label, Textarea } from './ui/input'
import { Switch } from './ui/switch'

interface Props {
  open: boolean
  /** 传入则为编辑模式 */
  editing?: Account
  /** 新建时预选的分组 ID */
  defaultGroupId?: string
  onOpenChange: (open: boolean) => void
  onCreated?: () => void
}

export function AccountDialog({ open, editing, defaultGroupId, onOpenChange, onCreated }: Props) {
  const { groups, accounts } = useAccounts()
  const count = accounts.length

  const [name, setName] = useState('')
  const [groupId, setGroupId] = useState('')
  const [addingGroup, setAddingGroup] = useState(false)
  const [newGroupName, setNewGroupName] = useState('')
  const [color, setColor] = useState(ACCOUNT_COLORS[0])
  const [stickyColor, setStickyColor] = useState<StickyColor>('amber')
  const [stickyNote, setStickyNote] = useState('')
  const [expiresAt, setExpiresAt] = useState('')
  const [quotaLabel, setQuotaLabel] = useState('')
  const [watchActivity, setWatchActivity] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(editing?.name ?? '')
    setGroupId(editing?.groupId ?? defaultGroupId ?? groups[0]?.id ?? '')
    setAddingGroup(false)
    setNewGroupName('')
    setColor(editing?.color ?? ACCOUNT_COLORS[count % ACCOUNT_COLORS.length])
    const existingNote = editing?.stickyNote ?? editing?.note ?? ''
    setStickyColor(editing?.stickyColor ?? (existingNote ? 'amber' : 'amber'))
    setStickyNote(existingNote)
    setExpiresAt(editing?.expiresAt ?? '')
    setQuotaLabel(editing?.quotaLabel ?? '')
    setWatchActivity(editing?.watchActivity ?? true)
  }, [open, editing, defaultGroupId, count, groups])

  const placeholder = `空间 ${count + 1}`

  const submit = async (): Promise<void> => {
    setSaving(true)
    try {
      let targetGroupId = groupId || groups[0]?.id
      if (addingGroup && newGroupName.trim()) {
        const createdGroup = await api.groups.create({
          name: newGroupName.trim(),
          color: ACCOUNT_COLORS[groups.length % ACCOUNT_COLORS.length]
        })
        targetGroupId = createdGroup.id
      }
      const input = {
        name: name.trim() || (editing?.name ?? placeholder),
        groupId: targetGroupId,
        color,
        note: stickyNote.trim() || undefined,
        stickyColor,
        stickyNote: stickyNote.trim(),
        expiresAt: expiresAt || undefined,
        quotaLabel: quotaLabel.trim() || undefined,
        watchActivity
      }
      if (editing) {
        await api.accounts.update(editing.id, input)
      } else {
        await api.accounts.create(input)
        onCreated?.()
      }
      onOpenChange(false)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? '编辑账号空间与便利贴' : '新建 Muse 独立空间'}
      description={editing ? undefined : '创建后会打开独立的 muse.ai 沙箱会话，在其中登录即可。'}
      className="w-[520px]"
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={saving} onClick={() => void submit()}>
            {editing ? '保存更改' : '创建并进入空间'}
          </Button>
        </>
      }
    >
      <form
        className="max-h-[70vh] space-y-4 overflow-y-auto pr-0.5"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="flex items-center gap-4 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3">
          <AccountAvatar name={name || placeholder} color={color} size="lg" />
          <div className="min-w-0">
            <div className="truncate font-semibold tracking-tight">{name || placeholder}</div>
            <div className="mt-0.5 truncate text-xs text-[var(--a-muted)]">
              {stickyNote.trim() || '独立持久化会话 · muse.ai'}
            </div>
          </div>
        </div>

        {/* 名称与所属分组 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="acc-name">空间显示名称</Label>
            <Input
              id="acc-name"
              autoFocus
              maxLength={32}
              placeholder={placeholder}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="acc-group">所属分组</Label>
              <button
                type="button"
                onClick={() => setAddingGroup((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--a-accent)]"
              >
                <FolderPlus className="size-3" />
                {addingGroup ? '选择已有' : '新建分组'}
              </button>
            </div>
            {addingGroup ? (
              <Input
                placeholder="输入新分组名，如：客户交付组"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
            ) : (
              <select
                id="acc-group"
                value={groupId}
                onChange={(e) => setGroupId(e.target.value)}
                className="h-10 w-full rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-3 text-xs text-[var(--a-text)] outline-none focus:border-[var(--a-accent)]"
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

        {/* 到期日与额度标记 */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="acc-exp">会员到期日（临期自动预警）</Label>
            <Input
              id="acc-exp"
              type="date"
              value={expiresAt}
              onChange={(e) => setExpiresAt(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="acc-quota">套餐 / 额度标记（可选）</Label>
            <Input
              id="acc-quota"
              maxLength={40}
              placeholder="如：Pro · 存储 60%"
              value={quotaLabel}
              onChange={(e) => setQuotaLabel(e.target.value)}
            />
          </div>
        </div>

        {/* 房间门上的彩色便利贴 */}
        <div className="space-y-2.5 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold">
              <StickyNote className="size-3.5" strokeWidth={1.75} />
              房间门彩色便利贴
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
                    borderColor:
                      stickyColor === sc ? 'var(--a-text)' : 'var(--a-border-strong)'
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

          <Textarea
            maxLength={140}
            placeholder="写一句贴在门上的提醒，如：客户审片密码 / 发布会母版切勿删除…"
            value={stickyNote}
            onChange={(e) => setStickyNote(e.target.value)}
            className="min-h-16 bg-[var(--a-surface)]"
          />
        </div>

        {/* 头像主题色标 */}
        <div className="space-y-1.5">
          <Label>头像主题色</Label>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {ACCOUNT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={cn(
                  'flex size-6 items-center justify-center rounded-full transition-transform hover:scale-110',
                  color === c &&
                    'ring-2 ring-[var(--a-text)] ring-offset-2 ring-offset-[var(--a-surface)]'
                )}
                style={{ background: c }}
              >
                {color === c && <Check className="size-3 text-white" strokeWidth={2.4} />}
              </button>
            ))}
          </div>
        </div>

        {/* 后台动静提醒开关 */}
        <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-3.5 py-2.5">
          <div>
            <div className="text-xs font-semibold">开启后台任务 / 网页动静提醒</div>
            <div className="mt-0.5 text-[11px] text-[var(--a-muted)]">
              账号在后台时若页面标题变化，发系统通知并亮未读红点
            </div>
          </div>
          <Switch checked={watchActivity} onCheckedChange={setWatchActivity} />
        </label>

        <button type="submit" hidden />
      </form>
    </Modal>
  )
}
