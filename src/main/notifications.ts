import { Notification, shell } from 'electron'
import type { ActivityNotification, DownloadEvent } from '@shared/types'
import { accountService } from './account-service'
import { db } from './store'

export function notifyDownload(e: DownloadEvent): void {
  if (!db.getSettings().notifyOnDownload || !Notification.isSupported()) return
  const name = accountService.get(e.accountId)?.name ?? '未知账号'
  const body =
    e.state === 'completed'
      ? `${e.filename}\n点击在文件夹中显示`
      : `${e.filename} ${e.state === 'cancelled' ? '已取消' : '下载中断'}`
  const n = new Notification({
    title: `【${name}】${e.state === 'completed' ? '下载完成' : '下载未完成'}`,
    body
  })
  if (e.state === 'completed') n.on('click', () => shell.showItemInFolder(e.savePath))
  n.show()
}

export function notifyActivity(item: ActivityNotification, onClick: () => void): void {
  if (!db.getSettings().enableActivityAlerts || !Notification.isSupported()) return
  const n = new Notification({
    title: `【${item.accountName}】${item.title}`,
    body: item.detail
  })
  n.on('click', onClick)
  n.show()
}
