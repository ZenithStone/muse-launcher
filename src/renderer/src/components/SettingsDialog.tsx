import {
  ArrowDown,
  ArrowUp,
  Edit3,
  FileJson,
  FolderOpen,
  Moon,
  Plus,
  Sun,
  Trash2
} from 'lucide-react'
import { useState } from 'react'
import { ACCOUNT_COLORS, DEFAULT_GROUP_ID } from '@shared/constants'
import type { AccountGroup, Settings } from '@shared/types'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { Button } from './ui/button'
import { Modal } from './ui/dialog'
import { Input, Label } from './ui/input'
import { Switch } from './ui/switch'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  onOpenImportExport: () => void
  onEditGroup: (g: AccountGroup) => void
  onDeleteGroup: (g: AccountGroup) => void
}

export function SettingsDialog({
  open,
  onOpenChange,
  onOpenImportExport,
  onEditGroup,
  onDeleteGroup
}: Props) {
  const { settings, groups, accounts, setSettings } = useAccounts()
  const [newGroup, setNewGroup] = useState('')

  const patch = async (p: Partial<Settings>): Promise<void> => {
    setSettings(await api.settings.update(p))
  }

  const pick = async (): Promise<void> => {
    const dir = await api.settings.pickDownloadRoot()
    if (dir) await patch({ downloadRoot: dir })
  }

  const addGroup = async (): Promise<void> => {
    const clean = newGroup.trim()
    if (!clean) return
    await api.groups.create({
      name: clean,
      color: ACCOUNT_COLORS[groups.length % ACCOUNT_COLORS.length]
    })
    setNewGroup('')
  }

  const moveGroup = (idx: number, delta: -1 | 1): void => {
    const nextIdx = idx + delta
    if (nextIdx < 0 || nextIdx >= groups.length) return
    const ids = groups.map((g) => g.id)
    const [moved] = ids.splice(idx, 1)
    ids.splice(nextIdx, 0, moved)
    void api.groups.reorder(ids)
  }

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title="工作台偏好设置"
      className="w-[540px]"
      footer={
        <Button variant="primary" onClick={() => onOpenChange(false)}>
          完成
        </Button>
      }
    >
      {settings && (
        <div className="max-h-[70vh] space-y-4 overflow-y-auto pr-0.5 text-xs">
          {/* 外观模式 */}
          <div className="space-y-1.5">
            <Label>外观主题</Label>
            <div className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-1.5">
              <button
                type="button"
                onClick={() => void patch({ theme: 'light' })}
                className="flex h-9 items-center justify-center gap-2 rounded-xl font-medium transition-all"
                style={{
                  background: settings.theme === 'light' ? 'var(--a-surface)' : 'transparent',
                  boxShadow: settings.theme === 'light' ? 'var(--a-shadow-card)' : 'none',
                  color: settings.theme === 'light' ? 'var(--a-text)' : 'var(--a-muted)'
                }}
              >
                <Sun className="size-4" strokeWidth={1.75} />
                Apple 银白浅色
              </button>
              <button
                type="button"
                onClick={() => void patch({ theme: 'dark' })}
                className="flex h-9 items-center justify-center gap-2 rounded-xl font-medium transition-all"
                style={{
                  background: settings.theme === 'dark' ? 'var(--a-surface)' : 'transparent',
                  boxShadow: settings.theme === 'dark' ? 'var(--a-shadow-card)' : 'none',
                  color: settings.theme === 'dark' ? 'var(--a-text)' : 'var(--a-muted)'
                }}
              >
                <Moon className="size-4" strokeWidth={1.75} />
                Apple 深空暗黑
              </button>
            </div>
          </div>

          {/* 闲置自动休眠策略 */}
          <div className="space-y-3 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-sm font-medium">闲置自动休眠（自动省内存）</div>
                <div className="mt-0.5 text-[var(--a-muted)]">
                  后台账号超过设定时长未操作自动休眠，Cookie 保留
                </div>
              </div>
              <select
                value={settings.autoSleepMinutes}
                onChange={(e) => void patch({ autoSleepMinutes: Number(e.target.value) })}
                className="h-8 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-3 text-xs font-medium text-[var(--a-text)] outline-none"
              >
                <option value={0}>关闭</option>
                <option value={15}>15 分钟</option>
                <option value={30}>30 分钟（推荐）</option>
                <option value={60}>60 分钟</option>
              </select>
            </div>

            <label className="flex cursor-pointer items-center justify-between border-t border-[var(--a-border)] pt-3">
              <span className="text-[var(--a-muted)]">下载或页面加载进行中自动跳过休眠</span>
              <Switch
                checked={settings.skipSleepWhenBusy}
                onCheckedChange={(v) => void patch({ skipSleepWhenBusy: v })}
              />
            </label>
          </div>

          {/* 动静提醒与到期预警 */}
          <div className="divide-y divide-[var(--a-border)] rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)]">
            <Row
              title="后台任务完成 / 网页动静提醒"
              desc="后台账号页面标题变化时发系统通知并亮红点"
              checked={settings.enableActivityAlerts}
              onChange={(v) => void patch({ enableActivityAlerts: v })}
            />
            <div className="flex items-center justify-between gap-4 p-3.5">
              <div>
                <div className="text-sm font-medium">会员到期提前预警天数</div>
                <div className="mt-0.5 text-[var(--a-muted)]">
                  剩余天数低于此值时在总览页与侧边栏高亮提示
                </div>
              </div>
              <select
                value={settings.expiryWarnDays}
                onChange={(e) => void patch({ expiryWarnDays: Number(e.target.value) })}
                className="h-8 rounded-full border border-[var(--a-border)] bg-[var(--a-surface)] px-3 text-xs font-medium text-[var(--a-text)] outline-none"
              >
                <option value={3}>提前 3 天</option>
                <option value={7}>提前 7 天（推荐）</option>
                <option value={15}>提前 15 天</option>
                <option value={30}>提前 30 天</option>
              </select>
            </div>
            <Row
              title="启动时恢复上次打开的账号"
              desc="关闭后，启动时仅加载上次最后使用的账号"
              checked={settings.restoreOnStartup}
              onChange={(v) => void patch({ restoreOnStartup: v })}
            />
            <Row
              title="下载完成时发送系统通知"
              desc="点击 Windows 通知可直接定位到导出文件"
              checked={settings.notifyOnDownload}
              onChange={(v) => void patch({ notifyOnDownload: v })}
            />
          </div>

          {/* 账号分组管理 */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5">
            <div className="text-sm font-medium">账号分组管理（{groups.length} 组）</div>
            <div className="space-y-1.5">
              {groups.map((g, idx) => {
                const cnt = accounts.filter((a) => a.groupId === g.id).length
                const isDefault = g.id === DEFAULT_GROUP_ID
                return (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[var(--a-surface)] px-3 py-2"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2 font-medium">
                      <span
                        className="size-2.5 shrink-0 rounded-full"
                        style={{ background: g.color }}
                      />
                      <span className="truncate">{g.name}</span>
                      <span className="tabular-nums shrink-0 text-[var(--a-subtle)]">({cnt})</span>
                      {isDefault && (
                        <span className="shrink-0 rounded-full bg-[var(--a-surface-subtle)] px-2 py-0.5 text-[10px] text-[var(--a-muted)]">
                          默认兜底
                        </span>
                      )}
                    </span>
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        disabled={idx === 0}
                        title="上移"
                        onClick={() => moveGroup(idx, -1)}
                        className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)] disabled:opacity-25"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === groups.length - 1}
                        title="下移"
                        onClick={() => moveGroup(idx, 1)}
                        className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)] disabled:opacity-25"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        title="编辑分组名称/颜色"
                        onClick={() => {
                          onOpenChange(false)
                          onEditGroup(g)
                        }}
                        className="rounded-full p-1 text-[var(--a-muted)] hover:bg-[var(--a-hover)] hover:text-[var(--a-text)]"
                      >
                        <Edit3 className="size-3.5" />
                      </button>
                      {!isDefault && (
                        <button
                          type="button"
                          title="删除分组"
                          onClick={() => {
                            onOpenChange(false)
                            onDeleteGroup(g)
                          }}
                          className="rounded-full p-1 text-[var(--a-muted)] hover:text-red-500"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="flex gap-2 pt-1">
              <Input
                placeholder="输入新分组名，如：社媒增长矩阵"
                value={newGroup}
                onChange={(e) => setNewGroup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    void addGroup()
                  }
                }}
                className="h-9 bg-[var(--a-surface)] text-xs"
              />
              <Button size="sm" onClick={() => void addGroup()}>
                <Plus className="size-3.5" /> 添加
              </Button>
            </div>
          </div>

          {/* 下载根目录 + 一键搬家箱 */}
          <div className="space-y-1.5">
            <Label>下载自动分流根目录</Label>
            <div className="flex gap-2">
              <div
                className="flex h-10 min-w-0 flex-1 items-center truncate rounded-xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] px-3.5 font-mono text-xs text-[var(--a-muted)] select-text"
                title={settings.downloadRoot}
              >
                {settings.downloadRoot}
              </div>
              <Button onClick={pick}>更改…</Button>
              <Button
                variant="ghost"
                size="icon"
                title="打开目录"
                onClick={() => api.settings.openDownloadDir()}
              >
                <FolderOpen strokeWidth={1.75} />
              </Button>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-2xl border border-[var(--a-border)] bg-[var(--a-surface-subtle)] p-3.5">
            <div>
              <div className="text-sm font-medium">账号配置一键搬家（导入 / 导出）</div>
              <div className="mt-0.5 text-[var(--a-muted)]">
                导出分组、彩色便利贴与到期日（不含密码与 Cookie）
              </div>
            </div>
            <Button
              size="sm"
              onClick={() => {
                onOpenChange(false)
                onOpenImportExport()
              }}
            >
              <FileJson className="size-3.5" /> 打开搬家箱
            </Button>
          </div>
        </div>
      )}
    </Modal>
  )
}

function Row(props: {
  title: string
  desc: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 p-3.5">
      <div>
        <div className="text-sm font-medium">{props.title}</div>
        <div className="mt-0.5 text-xs text-[var(--a-muted)]">{props.desc}</div>
      </div>
      <Switch checked={props.checked} onCheckedChange={props.onChange} />
    </label>
  )
}
