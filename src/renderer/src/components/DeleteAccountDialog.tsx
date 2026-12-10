import { AlertTriangle } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { Account } from '@shared/types'
import { api } from '@/lib/api'
import { AccountAvatar } from './AccountAvatar'
import { Button } from './ui/button'
import { Modal } from './ui/dialog'
import { Switch } from './ui/switch'

interface Props {
  account?: Account
  onClose: () => void
}

export function DeleteAccountDialog({ account, onClose }: Props) {
  const [clearData, setClearData] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (account) setClearData(true)
  }, [account])

  const confirm = async (): Promise<void> => {
    if (!account) return
    setBusy(true)
    try {
      await api.accounts.remove(account.id, clearData)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={!!account}
      onOpenChange={(o) => !o && onClose()}
      title="移除账号空间"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            取消
          </Button>
          <Button variant="danger" disabled={busy} onClick={confirm}>
            {busy ? '正在移除…' : '确认移除'}
          </Button>
        </>
      }
    >
      {account && (
        <div className="space-y-4">
          <div className="flex items-center gap-3.5">
            <AccountAvatar name={account.name} color={account.color} />
            <div className="text-sm">
              确定要移除「<span className="font-semibold">{account.name}</span>」吗？
              <div className="mt-0.5 text-xs text-[var(--a-muted)]">
                已下载到本地目录的素材文件不会被删除。
              </div>
            </div>
          </div>
          <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5">
            <div>
              <div className="text-sm font-medium">同时清空本地登录数据</div>
              <div className="mt-0.5 text-xs text-[var(--a-muted)]">
                清除该账号分区的 Cookie、缓存与本地存储
              </div>
            </div>
            <Switch checked={clearData} onCheckedChange={setClearData} />
          </label>
          {!clearData && (
            <div className="flex items-start gap-2 text-xs text-amber-600 dark:text-amber-400">
              <AlertTriangle className="mt-px size-3.5 shrink-0" />
              登录数据会保留在磁盘上，但无法再通过本应用访问。
            </div>
          )}
        </div>
      )}
    </Modal>
  )
}
