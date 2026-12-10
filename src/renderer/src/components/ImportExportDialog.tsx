import { Download, FileJson, ShieldCheck, Upload } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ExportBundle } from '@shared/types'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { Button } from './ui/button'
import { Modal } from './ui/dialog'
import { Switch } from './ui/switch'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onToast: (msg: string) => void
}

/** 账号配置一键导入 / 导出（搬家手提箱，绝不含 Cookie 或密码） */
export function ImportExportDialog({ open, onOpenChange, onToast }: Props) {
  const { groups, accounts } = useAccounts()
  const [tab, setTab] = useState<'export' | 'import'>('export')
  const [includeSticky, setIncludeSticky] = useState(true)
  const [includeSettings, setIncludeSettings] = useState(true)
  const [staged, setStaged] = useState<ExportBundle | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    setStaged(null)
    setError(null)
  }, [open])

  const handleExport = async (): Promise<void> => {
    setBusy(true)
    try {
      const savedPath = await api.config.exportToFile({ includeSticky, includeSettings })
      if (savedPath) {
        onToast('配置搬家包已安全导出（不含密码与 Cookie）')
        onOpenChange(false)
      }
    } finally {
      setBusy(false)
    }
  }

  const handlePickFile = async (): Promise<void> => {
    const res = await api.config.pickImportFile()
    if (!res) return
    if (res.error) {
      setError(res.error)
      setStaged(null)
    } else if (res.bundle) {
      setStaged(res.bundle)
      setError(null)
    }
  }

  const handleApplyImport = async (): Promise<void> => {
    if (!staged) return
    setBusy(true)
    try {
      const sum = await api.config.applyImport(staged)
      onToast(
        `导入完成：新增 ${sum.addedGroups} 分组、${sum.addedAccounts} 账号，更新 ${sum.updatedAccounts} 个便签`
      )
      onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  const existingNames = new Set(accounts.map((a) => a.name))
  const existingGroupIds = new Set(groups.map((g) => g.id))
  const existingGroupNames = new Set(groups.map((g) => g.name))

  const previewNewGroups = staged
    ? (staged.groups ?? []).filter(
        (g) => !existingGroupIds.has(g.id) && !existingGroupNames.has(g.name)
      ).length
    : 0
  const previewNewAccounts = staged
    ? (staged.accounts ?? []).filter((a) => !existingNames.has(a.name)).length
    : 0
  const previewMergeAccounts = staged
    ? (staged.accounts ?? []).filter((a) => existingNames.has(a.name)).length
    : 0

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="账号配置一键搬家（导入 / 导出）"
      className="w-[510px]"
    >
      <div className="space-y-4 text-xs">
        <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--a-border)] bg-[var(--a-accent-soft)] p-3.5 leading-relaxed">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-500" strokeWidth={1.75} />
          <div>
            <span className="font-semibold">安全搬家设计（不含钥匙）：</span>
            导出文件仅包含分组、账号名称、彩色便利贴、会员到期日与偏好设置，
            <strong>绝不包含密码与 Cookie 登录态</strong>。
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-full bg-[var(--a-surface-subtle)] p-1">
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
          <div className="space-y-4">
            <div className="space-y-3 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium">当前打包内容</span>
                <span className="tabular-nums font-mono text-[var(--a-muted)]">
                  {groups.length} 个分组 · {accounts.length} 个账号
                </span>
              </div>
              <label className="flex cursor-pointer items-center justify-between">
                <span>包含彩色便利贴、到期日与额度标记</span>
                <Switch checked={includeSticky} onCheckedChange={setIncludeSticky} />
              </label>
              <label className="flex cursor-pointer items-center justify-between">
                <span>包含闲置自动休眠、预警天数与各组分屏习惯</span>
                <Switch checked={includeSettings} onCheckedChange={setIncludeSettings} />
              </label>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button variant="primary" disabled={busy} onClick={() => void handleExport()}>
                <Download className="size-3.5" /> 另存为 .json 文件
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-col items-center justify-center gap-2.5 rounded-2xl border border-dashed border-[var(--a-border-strong)] bg-[var(--a-surface-subtle)] p-5 text-center">
              <FileJson className="size-6 text-[var(--a-muted)]" strokeWidth={1.5} />
              <div className="font-medium">选择此前导出的 muse-launcher-backup.json</div>
              <Button onClick={() => void handlePickFile()}>选择本地 JSON 文件…</Button>
            </div>

            {error && <div className="text-red-500">{error}</div>}

            {staged && (
              <div className="space-y-2.5 rounded-2xl border border-[var(--a-accent)] bg-[var(--a-surface-subtle)] p-4">
                <div className="font-semibold">
                  合并预览（本机已登录的 Cookie 完整保留，不会被覆盖）：
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-[var(--a-surface)] p-2">
                    <div className="tabular-nums text-base font-bold text-emerald-500">
                      +{previewNewGroups}
                    </div>
                    <div className="text-[var(--a-muted)]">新增分组</div>
                  </div>
                  <div className="rounded-xl bg-[var(--a-surface)] p-2">
                    <div className="tabular-nums text-base font-bold text-indigo-500">
                      +{previewNewAccounts}
                    </div>
                    <div className="text-[var(--a-muted)]">新增账号</div>
                  </div>
                  <div className="rounded-xl bg-[var(--a-surface)] p-2">
                    <div className="tabular-nums text-base font-bold text-amber-500">
                      ↻{previewMergeAccounts}
                    </div>
                    <div className="text-[var(--a-muted)]">同步更新便签</div>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => onOpenChange(false)}>
                取消
              </Button>
              <Button
                variant="primary"
                disabled={!staged || busy}
                onClick={() => void handleApplyImport()}
              >
                确认合并导入
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  )
}
