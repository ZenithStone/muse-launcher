/**
 * 专为 muse.ai 设计的轻量只读动静监听脚本与标题去噪规则：
 * - 零特权（不暴露任何 Node/Electron API），通过带前缀的 console.debug 传给主进程 console-message 事件
 * - 基线静默期（前 8 秒）不触发任何提醒，彻底消除刚启动加载历史消息导致的假红点
 * - 仅捕获 3 类真实动静：
 *   1) 状态跃迁：从「思考中/处理中/生成中/执行中/工作中」变为「空闲中」
 *   2) 对话新增：稳定后出现非用户输入且非纯状态词的真实新增消息片段（2 秒防抖合并流式输出）
 *   3) 网页原生 Notification 调用
 */

export const ACTIVITY_PREFIX = '__MUSE_ACTIVITY__:'

/** 过滤掉无意义的默认/加载态标题变化（彻底消除「标题更新为 Muse」类误报） */
const IGNORED_TITLES = new Set([
  'muse',
  'muse.ai',
  'https://muse.ai',
  'https://muse.ai/',
  'loading',
  'loading...',
  '加载中',
  '加载中...',
  '登录',
  'sign in',
  'log in',
  'meta',
  'about:blank'
])

/** 判断网页标题变化是否属于真实有意义的未读/完成信号 */
export function isMeaningfulTitleChange(prev: string, next: string): boolean {
  const p = prev.trim()
  const n = next.trim()
  if (!n || p === n) return false
  const lower = n.toLowerCase()
  if (IGNORED_TITLES.has(lower)) return false
  // 忽略纯域名/网址标题
  if (/^https?:\/\//i.test(n) || /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(n)) return false
  // 仅当新标题出现未读数字前缀或明确通知关键词时，才通过标题通道触发提醒
  return (
    /^\(\d+\)|^\[\d+\]|^[•●🔴]/u.test(n) ||
    /(新消息|已完成|完成|回复|通知|new message|completed|finished|done)/i.test(n)
  )
}

export interface MuseActivityPayload {
  kind: 'task-done' | 'new-message' | 'web-notification'
  title: string
  detail: string
}

/** 注入到 muse.ai 页面的纯只读监听脚本（幂等，重复执行不会重复挂载） */
export const MUSE_ACTIVITY_WATCHER_SCRIPT = `(() => {
  if (window.__museActivityWatcherInstalled) return;
  window.__museActivityWatcherInstalled = true;

  const PREFIX = ${JSON.stringify(ACTIVITY_PREFIX)};
  const emit = (payload) => {
    try { console.debug(PREFIX + JSON.stringify(payload)); } catch {}
  };

  // 1) 拦截网页原生 Notification 通知
  try {
    const OrigNotification = window.Notification;
    if (typeof OrigNotification === 'function') {
      const Wrapped = function(title, options) {
        emit({
          kind: 'web-notification',
          title: String(title || '收到新通知'),
          detail: String((options && options.body) || '来自 muse.ai 的网页通知')
        });
        return new OrigNotification(title, options);
      };
      Wrapped.prototype = OrigNotification.prototype;
      Object.defineProperty(Wrapped, 'permission', { get: () => OrigNotification.permission });
      Wrapped.requestPermission = (...args) => OrigNotification.requestPermission(...args);
      window.Notification = Wrapped;
    }
  } catch {}

  const BUSY_RE = /(思考中|处理中|生成中|执行中|工作中|回复中|搜索中|分析中|运行中|正在输入|thinking|working|generating|running|processing)/i;
  const IDLE_RE = /^(空闲中|idle)$/i;
  const NOISE_RE = /^(空闲中|消息|\\+\\s*消息|通话|邀请|主聊天|旁聊|搜索|刚刚|\\d+分钟前|\\d+秒前|muse|idle)$/i;

  const bootAt = Date.now();
  let lastHref = location.href;
  let lastNavAt = bootAt;
  let lastUserActionAt = 0;
  let wasBusy = false;
  let idleConfirmTimer = null;
  let msgDebounceTimer = null;
  let pendingSnippets = [];

  const markUserAction = () => { lastUserActionAt = Date.now(); };
  window.addEventListener('keydown', markUserAction, true);
  window.addEventListener('pointerdown', markUserAction, true);

  const inWarmup = () => Date.now() - bootAt < 8000 || Date.now() - lastNavAt < 4000;

  const checkStatusNode = (text) => {
    const t = text.trim();
    if (!t || t.length > 24) return;
    if (BUSY_RE.test(t)) {
      wasBusy = true;
      if (idleConfirmTimer) { clearTimeout(idleConfirmTimer); idleConfirmTimer = null; }
      return;
    }
    if (wasBusy && IDLE_RE.test(t)) {
      if (idleConfirmTimer) clearTimeout(idleConfirmTimer);
      idleConfirmTimer = setTimeout(() => {
        if (!wasBusy) return;
        wasBusy = false;
        if (inWarmup()) return;
        emit({
          kind: 'task-done',
          title: 'Muse 已完成任务',
          detail: '状态已切换为空闲中，点击查看最新结果'
        });
      }, 1500);
    }
  };

  const extractCleanText = (node) => {
    if (!node) return '';
    if (node.nodeType === 3) return (node.textContent || '').trim();
    if (node.nodeType !== 1) return '';
    const tag = node.tagName;
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEXTAREA' || tag === 'INPUT') return '';
    // 排除左侧导航与侧边栏列表，专注主聊天区域
    if (node.closest && node.closest('nav, aside, [role="navigation"]')) return '';
    return (node.innerText || node.textContent || '').replace(/\\s+/g, ' ').trim();
  };

  const flushSnippets = () => {
    msgDebounceTimer = null;
    const list = pendingSnippets;
    pendingSnippets = [];
    if (inWarmup()) return;
    if (Date.now() - lastUserActionAt < 2500) return;
    // 取最长的一段有意义新增文本作为预览
    const best = list
      .filter((s) => s.length >= 8 && !NOISE_RE.test(s) && !BUSY_RE.test(s))
      .sort((a, b) => b.length - a.length)[0];
    if (!best) return;
    emit({
      kind: 'new-message',
      title: '收到 Muse 新回复',
      detail: best.length > 72 ? best.slice(0, 72) + '…' : best
    });
  };

  const observer = new MutationObserver((mutations) => {
    if (location.href !== lastHref) {
      lastHref = location.href;
      lastNavAt = Date.now();
      wasBusy = false;
      pendingSnippets = [];
      return;
    }

    for (const m of mutations) {
      if (m.type === 'characterData') {
        const txt = (m.target.textContent || '').trim();
        checkStatusNode(txt);
      } else if (m.type === 'childList') {
        for (const added of m.addedNodes) {
          const txt = extractCleanText(added);
          if (!txt) continue;
          checkStatusNode(txt);
          if (!inWarmup() && txt.length >= 8 && txt.length < 2000 && !NOISE_RE.test(txt)) {
            pendingSnippets.push(txt);
          }
        }
      }
    }

    if (pendingSnippets.length > 0 && !inWarmup()) {
      if (msgDebounceTimer) clearTimeout(msgDebounceTimer);
      msgDebounceTimer = setTimeout(flushSnippets, 2200);
    }
  });

  if (document.body) {
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }
})();`
