import { randomUUID } from 'node:crypto'
import { EventEmitter } from 'node:events'
import { ACCOUNT_COLORS, DEFAULT_GROUP_ID } from '@shared/constants'
import type {
  Account,
  AccountGroup,
  AccountGroupInput,
  AccountInput,
  ExportBundle,
  ImportSummary
} from '@shared/types'
import { db } from './store'

/** 账号与分组变更事件，供 IPC 层广播给所有窗口 */
export const accountEvents = new EventEmitter<{
  changed: [Account[]]
  groupsChanged: [AccountGroup[]]
}>()

function sortedAccounts(list: Account[]): Account[] {
  return [...list].sort((a, b) => a.order - b.order)
}

function sortedGroups(list: AccountGroup[]): AccountGroup[] {
  return [...list].sort((a, b) => a.order - b.order)
}

function saveAccounts(list: Account[]): Account[] {
  const next = sortedAccounts(list)
  db.setAccounts(next)
  accountEvents.emit('changed', next)
  return next
}

function saveGroups(list: AccountGroup[]): AccountGroup[] {
  const next = sortedGroups(list)
  db.setGroups(next)
  accountEvents.emit('groupsChanged', next)
  return next
}

export const groupService = {
  list(): AccountGroup[] {
    return sortedGroups(db.getGroups())
  },

  create(input: AccountGroupInput): AccountGroup {
    const list = sortedGroups(db.getGroups())
    const group: AccountGroup = {
      id: `grp-${randomUUID().slice(0, 8)}`,
      name: input.name.trim() || `分组 ${list.length + 1}`,
      color: input.color || ACCOUNT_COLORS[list.length % ACCOUNT_COLORS.length],
      description: input.description?.trim() || undefined,
      order: 0
    }
    // 新建自定义分组默认插在「默认空间组」上方，保持默认空间组自然垫底收纳
    const defaultIdx = list.findIndex((g) => g.id === DEFAULT_GROUP_ID)
    const next = [...list]
    if (defaultIdx >= 0) next.splice(defaultIdx, 0, group)
    else next.push(group)
    next.forEach((g, i) => {
      g.order = i
    })
    saveGroups(next)
    return group
  },

  reorder(ids: string[]): void {
    const list = db.getGroups()
    const orderMap = new Map(ids.map((id, i) => [id, i]))
    const next = list.map((g, i) => ({
      ...g,
      order: orderMap.get(g.id) ?? ids.length + i
    }))
    saveGroups(next)
  },

  update(id: string, patch: Partial<AccountGroupInput>): AccountGroup | undefined {
    const list = db.getGroups()
    const idx = list.findIndex((g) => g.id === id)
    if (idx < 0) return undefined
    const cur = list[idx]
    list[idx] = {
      ...cur,
      name: patch.name !== undefined ? patch.name.trim() || cur.name : cur.name,
      color: patch.color ?? cur.color,
      description:
        patch.description !== undefined ? patch.description.trim() || undefined : cur.description
    }
    saveGroups(list)
    return list[idx]
  },

  /** 删除分组：「默认空间组」锁定不可删，其他分组删除后其下账号安全迁回默认空间组 */
  remove(id: string): boolean {
    if (id === DEFAULT_GROUP_ID) return false
    const list = db.getGroups()
    if (list.length <= 1) return false
    const rest = list.filter((g) => g.id !== id)
    if (rest.length === list.length) return false
    const fallback = rest.find((g) => g.id === DEFAULT_GROUP_ID)?.id ?? rest[0].id
    const accounts = db
      .getAccounts()
      .map((a) => (a.groupId === id ? { ...a, groupId: fallback } : a))
    saveGroups(rest.map((g, i) => ({ ...g, order: i })))
    saveAccounts(accounts)
    return true
  }
}

export const accountService = {
  list(): Account[] {
    return sortedAccounts(db.getAccounts())
  },

  get(id: string): Account | undefined {
    return db.getAccounts().find((a) => a.id === id)
  },

  create(input: AccountInput): Account {
    const list = db.getAccounts()
    const groups = db.getGroups()
    const validGroup = groups.some((g) => g.id === input.groupId)
      ? input.groupId
      : groups[0]?.id ?? DEFAULT_GROUP_ID
    const stickyNote = input.stickyNote?.trim() ?? input.note?.trim() ?? ''
    const account: Account = {
      id: randomUUID(),
      name: input.name.trim() || `空间 ${list.length + 1}`,
      groupId: validGroup,
      color: input.color || ACCOUNT_COLORS[list.length % ACCOUNT_COLORS.length],
      note: stickyNote || undefined,
      stickyColor: input.stickyColor ?? (stickyNote ? 'amber' : 'none'),
      stickyNote,
      expiresAt: input.expiresAt?.trim() || undefined,
      quotaLabel: input.quotaLabel?.trim() || undefined,
      watchActivity: input.watchActivity ?? true,
      order: list.length ? Math.max(...list.map((a) => a.order)) + 1 : 0,
      createdAt: Date.now()
    }
    saveAccounts([...list, account])
    return account
  },

  update(id: string, patch: Partial<AccountInput>): Account | undefined {
    const list = db.getAccounts()
    const idx = list.findIndex((a) => a.id === id)
    if (idx < 0) return undefined
    const cur = list[idx]
    const nextStickyNote =
      patch.stickyNote !== undefined
        ? patch.stickyNote.trim()
        : patch.note !== undefined
          ? patch.note.trim()
          : (cur.stickyNote ?? '')
    list[idx] = {
      ...cur,
      name: patch.name !== undefined ? patch.name.trim() || cur.name : cur.name,
      groupId: patch.groupId ?? cur.groupId,
      color: patch.color ?? cur.color,
      note: nextStickyNote || undefined,
      stickyColor: patch.stickyColor ?? cur.stickyColor,
      stickyNote: nextStickyNote,
      expiresAt:
        patch.expiresAt !== undefined ? patch.expiresAt.trim() || undefined : cur.expiresAt,
      quotaLabel:
        patch.quotaLabel !== undefined ? patch.quotaLabel.trim() || undefined : cur.quotaLabel,
      watchActivity: patch.watchActivity ?? cur.watchActivity
    }
    saveAccounts(list)
    return list[idx]
  },

  /** 批量设置某个分组下所有账号的动静提醒开关 */
  setGroupWatch(groupId: string, enabled: boolean): void {
    const list = db.getAccounts().map((a) =>
      a.groupId === groupId ? { ...a, watchActivity: enabled } : a
    )
    saveAccounts(list)
  },

  /** 记录上次访问的页面；高频调用，不触发广播 */
  setLastUrl(id: string, url: string): void {
    const list = db.getAccounts()
    const acc = list.find((a) => a.id === id)
    if (!acc || acc.lastUrl === url) return
    acc.lastUrl = url
    db.setAccounts(list)
  },

  remove(id: string): void {
    saveAccounts(db.getAccounts().filter((a) => a.id !== id))
  },

  reorder(ids: string[]): void {
    const list = db.getAccounts()
    ids.forEach((id, i) => {
      const acc = list.find((a) => a.id === id)
      if (acc) acc.order = i
    })
    saveAccounts(list)
  },

  /** 原子操作：跨组移动并重新排序（解决并发改组与排序竞态及拖入空组问题） */
  move(accountId: string, targetGroupId: string, beforeAccountId?: string): void {
    const groups = db.getGroups()
    if (!groups.some((g) => g.id === targetGroupId)) return
    const list = sortedAccounts(db.getAccounts())
    const fromIdx = list.findIndex((a) => a.id === accountId)
    if (fromIdx < 0) return

    const [moving] = list.splice(fromIdx, 1)
    moving.groupId = targetGroupId

    if (beforeAccountId && beforeAccountId !== accountId) {
      const targetIdx = list.findIndex((a) => a.id === beforeAccountId)
      if (targetIdx >= 0) {
        list.splice(targetIdx, 0, moving)
      } else {
        list.push(moving)
      }
    } else {
      // 未指定插在谁前面（例如拖到分组标题或空分组槽）：放到该目标分组最后一个账号之后
      let lastInGroup = -1
      for (let i = 0; i < list.length; i++) {
        if (list[i].groupId === targetGroupId) lastInGroup = i
      }
      if (lastInGroup >= 0) list.splice(lastInGroup + 1, 0, moving)
      else list.push(moving)
    }

    list.forEach((a, i) => {
      a.order = i
    })
    saveAccounts(list)
  },

  /** 构建安全导出搬家包（绝不含任何 Cookie、Session 路径或密码） */
  buildExportBundle(opts: { includeSticky: boolean; includeSettings: boolean }): ExportBundle {
    const groups = groupService.list()
    const accounts = accountService.list()
    const s = db.getSettings()
    return {
      schemaVersion: '2.0',
      exportedAt: new Date().toISOString(),
      containsCredentials: false,
      groups: groups.map(({ id, name, color, description }) => ({
        id,
        name,
        color,
        description
      })),
      accounts: accounts.map((a) => ({
        name: a.name,
        groupId: a.groupId,
        color: a.color,
        stickyColor: opts.includeSticky ? a.stickyColor : 'none',
        stickyNote: opts.includeSticky ? a.stickyNote : '',
        expiresAt: opts.includeSticky ? a.expiresAt : undefined,
        quotaLabel: opts.includeSticky ? a.quotaLabel : undefined,
        watchActivity: a.watchActivity
      })),
      settings: opts.includeSettings
        ? {
            autoSleepMinutes: s.autoSleepMinutes,
            skipSleepWhenBusy: s.skipSleepWhenBusy,
            enableActivityAlerts: s.enableActivityAlerts,
            expiryWarnDays: s.expiryWarnDays,
            groupGridPrefs: s.groupGridPrefs
          }
        : undefined
    }
  },

  /** 合并导入配置（同名账号仅同步便签/分组/到期日，绝不触碰本地已有 Cookie 会话） */
  applyImportBundle(bundle: ExportBundle): ImportSummary {
    const curGroups = db.getGroups()
    const groupIdMap = new Map<string, string>()
    let addedGroups = 0

    const nextGroups = [...curGroups]
    for (const g of bundle.groups ?? []) {
      const byId = nextGroups.find((x) => x.id === g.id)
      const byName = nextGroups.find((x) => x.name === g.name)
      if (byId) {
        groupIdMap.set(g.id, byId.id)
      } else if (byName) {
        groupIdMap.set(g.id, byName.id)
      } else {
        const newId = g.id || `grp-${randomUUID().slice(0, 8)}`
        nextGroups.push({
          id: newId,
          name: g.name?.trim() || `导入分组 ${nextGroups.length + 1}`,
          color: g.color || ACCOUNT_COLORS[nextGroups.length % ACCOUNT_COLORS.length],
          description: g.description,
          order: nextGroups.length
        })
        groupIdMap.set(g.id, newId)
        addedGroups++
      }
    }
    if (addedGroups > 0) saveGroups(nextGroups)

    const fallbackGroup = nextGroups[0]?.id ?? DEFAULT_GROUP_ID
    const curAccounts = db.getAccounts()
    const nextAccounts = [...curAccounts]
    let addedAccounts = 0
    let updatedAccounts = 0

    for (const item of bundle.accounts ?? []) {
      const cleanName = item.name?.trim()
      if (!cleanName) continue
      const mappedGroup =
        (item.groupId && groupIdMap.get(item.groupId)) ||
        (nextGroups.some((g) => g.id === item.groupId) ? item.groupId : fallbackGroup)
      const hitIdx = nextAccounts.findIndex((a) => a.name === cleanName)
      if (hitIdx >= 0) {
        const cur = nextAccounts[hitIdx]
        const note = item.stickyNote?.trim() ?? cur.stickyNote ?? ''
        nextAccounts[hitIdx] = {
          ...cur,
          groupId: mappedGroup,
          color: item.color || cur.color,
          note: note || undefined,
          stickyColor: item.stickyColor ?? cur.stickyColor,
          stickyNote: note,
          expiresAt: item.expiresAt ?? cur.expiresAt,
          quotaLabel: item.quotaLabel ?? cur.quotaLabel,
          watchActivity: item.watchActivity ?? cur.watchActivity
        }
        updatedAccounts++
      } else {
        const note = item.stickyNote?.trim() ?? ''
        nextAccounts.push({
          id: randomUUID(),
          name: cleanName,
          groupId: mappedGroup,
          color: item.color || ACCOUNT_COLORS[nextAccounts.length % ACCOUNT_COLORS.length],
          note: note || undefined,
          stickyColor: item.stickyColor ?? (note ? 'amber' : 'none'),
          stickyNote: note,
          expiresAt: item.expiresAt || undefined,
          quotaLabel: item.quotaLabel || undefined,
          watchActivity: item.watchActivity ?? true,
          order: nextAccounts.length,
          createdAt: Date.now()
        })
        addedAccounts++
      }
    }
    saveAccounts(nextAccounts)

    if (bundle.settings) {
      const curSettings = db.getSettings()
      db.setSettings({
        ...curSettings,
        autoSleepMinutes: bundle.settings.autoSleepMinutes ?? curSettings.autoSleepMinutes,
        skipSleepWhenBusy: bundle.settings.skipSleepWhenBusy ?? curSettings.skipSleepWhenBusy,
        enableActivityAlerts:
          bundle.settings.enableActivityAlerts ?? curSettings.enableActivityAlerts,
        expiryWarnDays: bundle.settings.expiryWarnDays ?? curSettings.expiryWarnDays,
        groupGridPrefs: {
          ...curSettings.groupGridPrefs,
          ...(bundle.settings.groupGridPrefs ?? {})
        }
      })
    }

    return { addedGroups, addedAccounts, updatedAccounts }
  }
}
