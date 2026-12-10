import { shell, type WebContents } from 'electron'
import { THEME_CHROME, isInAppUrl } from '@shared/constants'
import { db } from './store'

/**
 * 为嵌入 muse.ai 的 webContents 设置导航规则：
 * - 同窗口跳转（will-navigate）：放行所有 http/https/about 导航与表单提交，避免 auth.meta.com 等
 *   第三方登录重定向链、验证码回调在跳转时被截断扔给外部浏览器（导致丢 Cookie / POST 404）
 * - 新开窗口（setWindowOpenHandler）：muse.ai、第三方登录域名及 about:blank 在应用内弹窗打开并沿用
 *   同一 session（保证 OAuth 回调与 window.opener 生效）；其余纯外链交给系统默认浏览器
 */
export function applyNavigationGuard(wc: WebContents): void {
  wc.setWindowOpenHandler(({ url }) => {
    const isBlank = !url || url === 'about:blank'
    if (isBlank || isInAppUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 560,
          height: 720,
          autoHideMenuBar: true,
          backgroundColor: THEME_CHROME[db.getSettings().theme].surface,
          webPreferences: {
            session: wc.session,
            contextIsolation: true,
            sandbox: true,
            nodeIntegration: false
          }
        }
      }
    }
    if (/^https?:/i.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })

  wc.on('will-navigate', (e, url) => {
    if (/^(https?|about):/i.test(url)) return
    e.preventDefault()
    if (/^mailto:/i.test(url)) void shell.openExternal(url)
  })

  // 弹出的子窗口（如 OAuth 登录窗口）同样套用规则
  wc.on('did-create-window', (child) => {
    child.setMenu(null)
    applyNavigationGuard(child.webContents)
  })
}
