import { AlertTriangle, Check } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ACCOUNT_COLORS, DEFAULT_GROUP_ID } from '@shared/constants'
import type { AccountGroup } from '@shared/types'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAccounts } from '@/store/accounts'
import { Button } from './ui/button'
import { Modal } from './ui/dialog'
import { Input, Label } from './ui/input'

interface GroupDialogProps {
  open: boolean
  editing?: AccountGroup
  onOpenChange: (open: boolean) => void
  onToast?: (msg: string) => void
}

/** 独立的新建 / 编辑分组弹窗（默认空间组也允许改名换色） */
export function GroupDialog({ open, editing, onOpenChange, onToast }: GroupDialogProps) {
  const groups = useAccounts((s) => s.groups)
  const [name, setName] = useState('')
  const [color, setColor] = useState(ACCOUNT_COLORS[0])
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(editing?.name ?? '')
    setColor(editing?.color ?? ACCOUNT_COLORS[groups.length % ACCOUNT_COLORS.length])
    setDescription(editing?.description ?? '')
  }, [open, editing, groups.length])

  const placeholder = `分组 ${groups.length + 1}`

  const submit = async (): Promise<void> => {
    setSaving(true)
    try {
      const payload = {
        name: name.trim() || (editing?.name ?? placeholder),
        color,
        description: description.trim() || undefined
      }
      if (editing) {
        await api.groups.update(editing.id, payload)
        onToast?.(`已更新分组「${payload.name}」`)
      } else {
        await api.groups.create(payload)
        onToast?.(`已创建分组「${payload.name}」`)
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
      title={editing ? '编辑账号分组' : '新建账号分组'}
      description={
        editing?.id === DEFAULT_GROUP_ID
          ? '这是兜底分组（不可删除），但你可以自由改名或更换颜色。'
          : editing
            ? '修改分组名称、颜色标识或用途简介。'
            : '新建分组默认排在「默认空间组」上方，你也可以随时拖拽调整分组顺序。'
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            取消
          </Button>
          <Button variant="primary" disabled={saving} onClick={() => void submit()}>
            {editing ? '保存修改' : '创建分组'}
          </Button>
        </>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="grp-name">分组名称</Label>
          <Input
            id="grp-name"
            autoFocus
            maxLength={24}
            placeholder="例如：核心主号组 / 社媒矩阵 / 客户交付"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="space-y-1.5">
          <Label>分组色标</Label>
          <div className="flex flex-wrap gap-2 pt-0.5">
            {ACCOUNT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                className={cn(
                  'flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110',
                  color === c &&
                    'ring-2 ring-[var(--a-text)] ring-offset-2 ring-offset-[var(--a-surface)]'
                )}
                style={{ background: c }}
              >
                {color === c && <Check className="size-3.5 text-white" strokeWidth={2.4} />}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="grp-desc">用途简介（可选）</Label>
          <Input
            id="grp-desc"
            maxLength={60}
            placeholder="例如：专门存放外发给客户审片的账号"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  )
}

/** 安全删除分组二次确认弹窗（明确提示组内账号会无损迁回默认空间组） */
export function DeleteGroupDialog({
  group,
  onClose,
  onToast
}: {
  group?: AccountGroup
  onClose: () => void
  onToast?: (msg: string) => void
}) {
  const { accounts, groups } = useAccounts()
  const [busy, setBusy] = useState(false)

  const count = group ? accounts.filter((a) => a.groupId === group.id).length : 0
  const fallbackName =
    groups.find((g) => g.id === DEFAULT_GROUP_ID)?.name ?? groups[0]?.name ?? '默认空间组'

  const confirm = async (): Promise<void> => {
    if (!group) return
    setBusy(true)
    try {
      const ok = await api.groups.remove(group.id)
      if (ok) {
        onToast?.(
          count > 0
            ? `已删除分组「${group.name}」，组内 ${count} 个空间已安全移至「${fallbackName}」`
            : `已删除分组「${group.name}」`
        )
      }
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!group}
      onOpenChange={(o) => !o && onClose()}
      title="删除账号分组"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button variant="danger" disabled={busy} onClick={() => void confirm()}>
            {busy ? '正在删除…' : '确认删除'}
          </Button>
        </>
      }
    >
      {group && (
        <div className="space-y-3.5 text-sm">
          <div>
            确定要删除分组「<span className="font-semibold">{group.name}</span>」吗？
          </div>
          {count > 0 ? (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs leading-relaxed">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" strokeWidth={1.75} />
              <div>
                该分组下还有 <strong>{count} 个账号空间</strong>。删除分组后，这些账号会
                <strong>安全移回「{fallbackName}」</strong>，登录态与下载文件均不会丢失。
              </div>
            </div>
          ) : (
            <div className="text-xs text-[var(--a-muted)]">该分组当前为空，删除后不影响任何账号。</div>
          )}
        </div>
      )}
    </Modal>
  )
}
