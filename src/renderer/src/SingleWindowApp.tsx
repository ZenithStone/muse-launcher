import { useEffect, useState } from 'react'
import { ContentViewport } from '@/components/ContentViewport'
import { FullscreenTopBar } from '@/components/FullscreenTopBar'
import { Toolbar } from '@/components/Toolbar'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'

/** 独立账号窗口：Apple 胶囊标题栏 + 圆角主舞台（支持 F11 沉浸式全屏） */
export default function SingleWindowApp({ accountId }: { accountId: string }) {
  const account = useAccounts((s) => s.accounts.find((a) => a.id === accountId))
  const state = useViews((s) => s.states[accountId])
  const [fullscreenState, setFullscreenState] = useState({ immersive: false, native: false })
  const isFullscreen = fullscreenState.immersive
  const isNativeFullscreen = fullscreenState.native

  useEffect(() => {
    document.title = account ? `${account.name} · Muse` : 'Muse'
  }, [account])

  useEffect(() => {
    return api.window.onFullscreenChanged((fs) => setFullscreenState(fs))
  }, [])

  return (
    <div
      className={`flex h-full flex-col bg-[var(--a-backdrop)] ${isFullscreen ? '' : 'px-2.5 pb-2.5'}`}
    >
      {isFullscreen ? (
        <FullscreenTopBar title={account?.name ?? 'Muse 独立窗口'} />
      ) : (
        <Toolbar
          account={account}
          state={state}
          mode="single"
          nativeFullscreen={isNativeFullscreen}
        />
      )}
      <ContentViewport fullscreen={isFullscreen} />
    </div>
  )
}
