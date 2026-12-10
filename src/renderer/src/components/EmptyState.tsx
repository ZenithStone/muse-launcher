import {
  ExternalLink,
  FolderCheck,
  Layers,
  MousePointerClick,
  PanelTopOpen,
  Plus,
  ShieldCheck,
  Sparkles
} from 'lucide-react'
import type { Account, ViewState } from '@shared/types'
import { api } from '@/lib/api'
import { AccountAvatar } from './AccountAvatar'
import { Button } from './ui/button'

/** 没有任何账号时的 Apple 展示风空状态引导页 */
export function EmptyState({ onCreate }: { onCreate: () => void }) {
  const features = [
    {
      icon: ShieldCheck,
      title: '物理级会话沙箱',
      desc: '每个账号独立的 Cookie 与本地缓存，彻底告别反复退出重登。'
    },
    {
      icon: Layers,
      title: 'Bento 总览与独立小窗',
      desc: '日常 Ctrl+1~9 流畅秒切，审片对比时一键剥离为独立系统窗口。'
    },
    {
      icon: FolderCheck,
      title: '下载素材智能分流',
      desc: '导出原片按「账号名 / 日期」自动归档，完成即发系统通知。'
    }
  ]

  return (
    <div className="flex h-full items-center justify-center overflow-y-auto px-8 py-12">
      <div className="flex max-w-2xl flex-col items-center text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--a-accent-soft)] px-3 py-1 text-xs font-semibold text-[var(--a-accent)]">
          <Sparkles className="size-3.5" strokeWidth={1.75} />
          Muse Multi-Account Studio
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          优雅管理你的每一个 Muse 创作空间
        </h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--a-muted)]">
          创建第一个账号后，将自动分配专属持久化会话分区，后续每次打开应用均自动保持登录状态。
        </p>
        <Button variant="primary" size="lg" className="mt-7" onClick={onCreate}>
          <Plus strokeWidth={1.75} /> 创建第一个 Muse 空间
        </Button>

        <div className="mt-12 grid w-full grid-cols-1 gap-4 text-left sm:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="apple-card p-5">
              <div className="flex size-9 items-center justify-center rounded-xl bg-[var(--a-accent-soft)] text-[var(--a-accent)]">
                <f.icon className="size-4" strokeWidth={1.75} />
              </div>
              <div className="mt-3.5 text-sm font-semibold tracking-tight">{f.title}</div>
              <div className="mt-1.5 text-xs leading-relaxed text-[var(--a-muted)]">{f.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/** 有账号但未选中任何账号 */
export function PickHint() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 text-[var(--a-muted)]">
      <MousePointerClick className="size-8 text-[var(--a-subtle)]" strokeWidth={1.5} />
      <div className="text-sm">从左侧选择一个账号空间，或按 Ctrl+K 快速跳转</div>
    </div>
  )
}

/** 当前账号已剥离到独立窗口 */
export function DetachedPlaceholder({ account }: { account: Account; state: ViewState }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-4 p-8 text-center">
      <div className="relative">
        <AccountAvatar name={account.name} color={account.color} size="lg" />
        <div className="absolute -right-1.5 -bottom-1.5 rounded-full border-2 border-[var(--a-surface)] bg-[var(--a-surface-subtle)] p-1">
          <ExternalLink className="size-3.5 text-[var(--a-muted)]" strokeWidth={1.75} />
        </div>
      </div>
      <div>
        <div className="text-base font-semibold tracking-tight">
          「{account.name}」正在独立窗口中运行
        </div>
        <div className="mt-1 text-xs text-[var(--a-muted)]">
          跨屏并排运行中，关闭独立窗口时会自动无损收回到这里
        </div>
      </div>
      <div className="mt-1 flex gap-2.5">
        <Button onClick={() => api.view.detach(account.id)}>
          <ExternalLink strokeWidth={1.75} /> 定位到该窗口
        </Button>
        <Button variant="primary" onClick={() => api.view.attach(account.id)}>
          <PanelTopOpen strokeWidth={1.75} /> 收回到主舞台
        </Button>
      </div>
    </div>
  )
}
