import { useEffect, useState } from 'react'
import { api } from '@/lib/api'
import { useAccounts } from '@/store/accounts'
import { useViews } from '@/store/views'

function applyDocumentTheme(theme: 'light' | 'dark'): void {
  document.documentElement.setAttribute('data-theme', theme)
}

/** 拉取初始数据并订阅主进程推送，返回是否已就绪 */
export function useBridge(): boolean {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const acc = useAccounts.getState()
    const views = useViews.getState()
    let alive = true

    void api.bootstrap().then((b) => {
      if (!alive) return
      applyDocumentTheme(b.settings.theme)
      acc.setGroups(b.groups)
      acc.setAccounts(b.accounts)
      acc.setSettings(b.settings)
      acc.setDownloads(b.downloads)
      acc.setNotifications(b.notifications)
      acc.setAutoSleptIds(b.autoSleptIds)
      acc.setActiveId(b.activeId)
      views.reset(b.states)
      setReady(true)
    })

    const offs = [
      api.groups.onChanged((list) => acc.setGroups(list)),
      api.accounts.onChanged((list) => acc.setAccounts(list)),
      api.view.onActiveChanged((id) => acc.setActiveId(id)),
      api.view.onStateChanged((s) => views.upsert(s)),
      api.view.onRemoved((id) => views.remove(id)),
      api.view.onAutoSleptChanged((ids) => acc.setAutoSleptIds(ids)),
      api.settings.onChanged((s) => {
        applyDocumentTheme(s.theme)
        acc.setSettings(s)
      }),
      api.downloads.onUpdated((list) => acc.setDownloads(list)),
      api.notifications.onUpdated((list) => acc.setNotifications(list))
    ]
    return () => {
      alive = false
      offs.forEach((off) => off())
    }
  }, [])

  return ready
}
