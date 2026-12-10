import { session, type Session } from 'electron'
import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync } from 'node:fs'
import { join, parse } from 'node:path'
import type { DownloadEvent, DownloadRecord } from '@shared/types'
import { accountService } from './account-service'
import { db } from './store'

/** 去掉 Electron 与应用名标识的标准 Chrome UA，按当前操作系统自动匹配，降低第三方登录被拦截概率 */
export const CHROME_UA =
  process.platform === 'darwin'
    ? `Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`
    : `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${process.versions.chrome} Safari/537.36`

/** 嵌入页面允许申请的权限，其余一律拒绝 */
const ALLOWED_PERMISSIONS = new Set(['notifications', 'fullscreen', 'clipboard-sanitized-write'])

interface Hooks {
  onDownloadStart: (accountId: string) => void
  onDownloadRecord: (record: DownloadRecord) => void
  onDownloadDone: (e: DownloadEvent, record: DownloadRecord) => void
}

let hooks: Hooks | null = null
const sessions = new Map<string, Session>()

export function initSessionManager(h: Hooks): void {
  hooks = h
}

export function partitionOf(accountId: string): string {
  return `persist:muse-${accountId}`
}

/** 文件夹名中去掉 Windows 不允许的字符 */
export function safeDirName(name: string): string {
  const cleaned = Array.from(name, (ch) =>
    ch.charCodeAt(0) < 32 || '<>:"/\\|?*'.includes(ch) ? '_' : ch
  )
    .join('')
    .replace(/[. ]+$/, '')
    .slice(0, 60)
  return cleaned || 'account'
}

export function accountDownloadDir(accountId: string): string {
  const acc = accountService.get(accountId)
  return join(db.getSettings().downloadRoot, safeDirName(acc?.name ?? accountId))
}

function today(): string {
  const d = new Date()
  const p = (n: number): string => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

/** 同名文件自动追加 (1)、(2)… 避免覆盖 */
function uniquePath(dir: string, filename: string): string {
  const { name, ext } = parse(filename)
  let candidate = join(dir, filename)
  for (let i = 1; existsSync(candidate); i++) candidate = join(dir, `${name} (${i})${ext}`)
  return candidate
}

export function getAccountSession(accountId: string): Session {
  const cached = sessions.get(accountId)
  if (cached) return cached

  const ses = session.fromPartition(partitionOf(accountId))
  ses.setUserAgent(CHROME_UA)

  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(ALLOWED_PERMISSIONS.has(permission))
  })

  ses.on('will-download', (_e, item) => {
    const acc = accountService.get(accountId)
    const dir = join(accountDownloadDir(accountId), today())
    mkdirSync(dir, { recursive: true })
    const savePath = uniquePath(dir, item.getFilename())
    item.setSavePath(savePath)

    const id = randomUUID()
    const createdAt = Date.now()
    const buildRecord = (state: DownloadRecord['state']): DownloadRecord => ({
      id,
      accountId,
      accountName: acc?.name ?? '未知账号',
      accountColor: acc?.color ?? '#4f46e5',
      filename: item.getFilename(),
      savePath,
      totalBytes: item.getTotalBytes(),
      receivedBytes: item.getReceivedBytes(),
      state,
      createdAt
    })

    hooks?.onDownloadStart(accountId)
    hooks?.onDownloadRecord(buildRecord('progressing'))

    let lastPush = 0
    item.on('updated', () => {
      const now = Date.now()
      if (now - lastPush < 250) return
      lastPush = now
      hooks?.onDownloadRecord(buildRecord('progressing'))
    })

    item.once('done', (_ev, state) => {
      const rec = buildRecord(state)
      hooks?.onDownloadDone({ accountId, filename: item.getFilename(), savePath, state }, rec)
    })
  })

  sessions.set(accountId, ses)
  return ses
}

/** 清除账号的全部登录与缓存数据（删除账号时可选） */
export async function clearAccountData(accountId: string): Promise<void> {
  const ses = getAccountSession(accountId)
  await ses.clearStorageData()
  await ses.clearCache()
  await ses.clearAuthCache()
  sessions.delete(accountId)
}
