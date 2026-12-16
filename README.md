# Muse 多账号启动器（Muse Studio）

一款面向 [muse.ai](https://muse.ai/) 的跨平台桌面多账号工作台（支持 **Windows x64** 与 **macOS Apple Silicon**），采用 Apple 展示风界面（银白浅色 / 深空暗黑双外观）。

核心基于 Electron `session.fromPartition` 实现账号间 Cookie、LocalStorage、IndexedDB 与缓存的**物理级隔离**，让你在一个应用内同时登录并管理多个 Muse 账号，重启后自动保持登录态，无需反复退出重登。

> **免责声明**：本项目为个人开源开发的非官方第三方桌面多窗口容器，与 Muse / Meta 官方不存在任何隶属、授权或合作关系。应用仅提供本地浏览器会话隔离与效率辅助，不收集或存储任何账号密码，不含指纹伪装、自动化群控或绕过风控功能。使用前请确保遵守目标平台的用户协议。

---

## 核心功能

### 1. 多账号物理隔离与免登保持
- 每个账号空间分配独立持久化分区（`persist:muse-<uuid>`），登录状态互不串号。
- 针对 Meta / Google / Apple 等第三方 OAuth 登录回调与二次验证做了应用内导航放行，避免跳转外部浏览器导致丢会话或 `404`。
- 外链弹窗自动交由系统默认浏览器打开，嵌入页面严格开启 `contextIsolation` + `sandbox` 且不注入任何 Node 权限。

### 2. 三种工作视图 + 独立系统小窗
- **专注舞台**：单账号沉浸对话，顶部可贴单行彩色便利贴与到期提醒。
- **同屏分屏监控墙（`1×2 / 2×2 / 3×3`）**：
  - 支持自由下滑查看全部窗口，配套楼层快跳翻页胶囊（避免与网页内部滚动冲突）。
  - 支持 **Chromium 原生矢量缩放**（`55% ~ 100%` 或按密度自动推荐）与 **竖屏长对话比例**，清晰展示 Muse 聊天流；切回单页自动恢复 `100%`。
  - 休眠或滚出可视区的格子自动释放/隐藏原生网页进程，不占多余内存、不遮挡顶栏。
- **Bento 便签总览墙**：集中查看全部空间、临期/过期预警横幅与下载归档统计。
- **独立小窗**：任意账号可一键剥离为独立系统窗口（页面不重新加载），并记忆窗口位置与大小，关闭独立窗自动无损收回主窗口。

### 3. 账号分组、彩色便利贴与到期预警
- 左侧栏支持**独立建组**、**分组拖拽上下排序**（默认空间组自然垫底兜底）、**跨组拖放账号（含空分组虚线落脚槽）**以及分组右键菜单。
- 分屏墙与分组深度联动：每个分组独立记忆偏好的网格密度，支持一键 **「仅唤醒本组 · 休眠他组」** 与全组静音/开启提醒。
- 每个空间可贴 5 色便利贴、手动标注额度并设置会员到期日，临期或过期自动高亮预警。

### 4. 沉浸式全屏、自动休眠与精准动静提醒
- **原生全屏与沉浸式全屏**：macOS 点击左上角绿色全屏按钮或按 `Ctrl+⌘+F` 可将整个 Launcher 铺满屏幕并完整保留多账号切换；按 `F11` 或 `Ctrl+Shift+F`（macOS 为 `⌘+Shift+F`）则进入沉浸式全屏隐藏侧边栏与地址栏，按 `F11`、双击 `Esc` 或鼠标移至屏幕最顶部 `6px` 灵动热区滑出控制条退出。
- **闲置自动休眠**：支持设定 `15 / 30 / 60 分钟` 闲置自动卸载后台渲染进程释放内存（保留登录 Cookie），下载或加载中自动跳过保护。
- **精准任务完成 / 动静提醒**：内置默认标题去噪 + Muse 只读状态跃迁/新回复监听，仅在后台账号收到真实新回复或从处理中切回「空闲中」时亮红点并发送系统通知。

### 5. 下载自动分流 & 配置一键搬家
- **下载自动分流**：每个账号下载的文件自动归档到 `下载根目录/<账号名>/<YYYY-MM-DD>/`，完成后发系统通知，点击可在文件管理器直接定位。
- **配置一键导入导出**：导出 `.json` 搬家包同步分组、彩色便利贴、到期日与偏好设置。**严格不包含 Cookie、Session 或任何密码**，导入时只合并配置，绝不覆盖本机已有登录态。

---

## 下载与安装

前往仓库 [Releases](https://github.com/ZenithStone/muse-launcher/releases) 页面下载对应系统的最新安装包：

- **Windows (x64)**：`MuseLauncher-Setup-x.y.z.exe`（NSIS 安装程序）
- **macOS (Apple Silicon M1/M2/M3/M4/M5/M6)**：`MuseLauncher-x.y.z-arm64.dmg`（或 `.zip`）

> **关于安装包安全提示（未配置商业代码签名）**：
> - 本项目为个人免费开源软件，未购买 Apple / Microsoft 付费代码签名证书，首次安装运行可能触发 **Windows SmartScreen**（点击「更多信息 → 仍要运行」）或 **macOS 门禁拦截**。
> - 所有 Release 安装包均由本仓库 [GitHub Actions](./.github/workflows/release.yml) 直接从当前公开源码云端自动编译发布，你可随时在 **Actions** 页面核对每次构建日志，或按下方步骤本地自行编译。
> - **macOS 首次打开**：拖入「应用程序」后若提示“已损坏”或“无法验证开发者”，在终端执行一次以下命令即可永久正常打开（详见 [MAC_INSTALL.md](./MAC_INSTALL.md)）：
> ```bash
> xattr -cr /Applications/MuseLauncher.app
> ```

---

## 快捷键速查

| 功能 | Windows | macOS |
|---|---|---|
| Spotlight 搜索账号 / 便利贴 | `Ctrl + K` | `⌘ + K` |
| 快速切换前 9 个账号空间 | `Ctrl + 1 ~ 9` | `⌘ + 1 ~ 9` |
| 新建账号空间 | `Ctrl + N` | `⌘ + N` |
| 刷新当前账号页面 | `Ctrl + R` / `F5` | `⌘ + R` / `F5` |
| 页面后退 / 前进 | `Alt + ← / →` | `⌘ + [ / ]` 或 `⌥ + ← / →` |
| 进入 / 退出原生全屏（保留完整界面） | 窗口最大化 | 左上角绿灯 / `Ctrl + ⌘ + F` |
| 进入 / 退出沉浸式全屏 | `F11` / `Ctrl + Shift + F` | `⌘ + Shift + F` / `F11` |
| 沉浸全屏下辅助退出（防误触） | 双击 `Esc` | 双击 `Esc` |
| 打开偏好设置 | `Ctrl + ,` | `⌘ + ,` |
| 打开当前页面 DevTools | `F12` / `Ctrl + Shift + I` | `F12` / `⌘ + Shift + I` |

---

## 技术栈与目录结构

- **框架**：Electron 45（`WebContentsView` + `session.fromPartition`）+ `electron-vite`
- **前端**：React 19 + TypeScript + Tailwind CSS v4 + Zustand + Radix Dialog + Lucide Icons
- **存储与打包**：`electron-store` + `electron-builder` + GitHub Actions 双平台自动化发布

```text
muse-launcher/
├─ .github/workflows/release.yml   # Windows + macOS (arm64) 云端自动构建与 Release 发布
├─ electron.vite.config.ts         # 主进程 / preload / 渲染进程三端构建配置
├─ electron-builder.yml            # Win (NSIS) 与 Mac (DMG/ZIP arm64) 打包配置
├─ resources/                      # icon.ico (256px) 与 icon.png (1024px)
├─ scripts/make-icon.ps1           # 高清双平台图标生成脚本
├─ prototype/                      # 独立隔离的高保真交互原型（不影响正式打包）
└─ src/
   ├─ shared/                      # 主/渲染进程共享类型、IPC 通道常量、主题与便签配色
   ├─ main/                        # 主进程：窗口管理、多视图分屏与缩放、会话隔离、自动休眠、
   │                               #   Muse 只读动静监听、导航守卫、快捷键与 IPC 注册
   ├─ preload/                     # 安全暴露强类型 window.api
   └─ renderer/                    # React 壳界面：分组空间坞、分屏监控墙、Bento 便签墙、
                                   #   Spotlight、动静/下载抽屉与配置搬家弹窗
```

---

## 本地开发与双系统发版

环境要求：**Node.js 20+**（推荐 Node 24）与 **npm**。

```bash
# 安装依赖
npm install

# 开发模式（热重载）
npm run dev

# 代码规范检查与类型检查
npm run lint
npm run typecheck

# 三端生产构建
npm run build

# 本机打包（按当前操作系统）
npm run dist:win     # Windows x64 NSIS 安装包
npm run dist:mac     # macOS Apple Silicon (.dmg / .zip，需在 macOS 上运行)

# 运行隔离的高保真前端原型
npm run proto:dev
```

### 云端同步双系统发版（GitHub Actions）
项目已内置 [.github/workflows/release.yml](./.github/workflows/release.yml)，支持两种触发方式：
1. **推送版本标签（自动创建 GitHub Release）**：
   ```bash
   git tag v0.2.6
   git push origin v0.2.6
   ```
2. **手动触发**：在仓库 **Actions → Build & Release (Windows + macOS Apple Silicon)** 页面点击 **Run workflow**。

---

## 数据存储与安全说明

- **本地数据目录**（卸载重装或升级版本均保留）：
  - Windows：`%APPDATA%\MuseLauncher`
  - macOS：`~/Library/Application Support/MuseLauncher`
- **隐私与安全**：本应用不保存任何账号密码，所有登录态由站点自身 Cookie 维持在各账号专属本地分区中；配置导出功能主动剥离所有凭证数据。
- **使用合规**：本工具仅提供浏览器会话隔离与效率辅助，不含指纹伪装或绕过风控功能，多账号使用请遵守目标平台的用户协议。

---

## 开源协议

本项目基于 [MIT License](./LICENSE) 开源发布。软件按“原样（AS IS）”提供，使用风险由使用者自行承担。
