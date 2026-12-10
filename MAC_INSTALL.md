# 双系统（Windows + macOS Apple Silicon）打包与安装说明

## 一、如何用 GitHub Actions 云端同步打双系统包

### 首次配置（只需做一次）
1. 在 GitHub 上新建一个仓库（公开或私有均可，例如 `muse-launcher`）。
2. 在本项目根目录执行以下命令关联并推送代码：
   ```bash
   git remote add origin https://github.com/<你的用户名>/<你的仓库名>.git
   git push -u origin main
   ```

### 以后每次更新同步打出 Windows + Mac 安装包
- **方式 A（推荐，自动发布到 Releases 页面）**：
  ```bash
  git tag v0.2.4
  git push origin v0.2.4
  ```
  推送标签后约 3 分钟，打开仓库右侧 **Releases**，即可直接下载：
  - Windows 安装包：`MuseLauncher-Setup-0.2.4.exe`
  - macOS (Apple Silicon) 安装包：`MuseLauncher-0.2.4-arm64.dmg` 与 `.zip`
- **方式 B（网页一键手动触发）**：
  打开 GitHub 仓库 → **Actions** → 选中 **Build & Release (Windows + macOS Apple Silicon)** → 点右侧 **Run workflow**，等待约 3 分钟即可在页面底部 **Artifacts** 下载双平台包。

---

## 二、macOS（M1/M2/M3/M4/M5/M6）首次安装与打开说明

1. 双击下载好的 `MuseLauncher-x.y.z-arm64.dmg`，将 `MuseLauncher` 图标拖入 **Applications（应用程序）** 文件夹。
2. 由于个人构建未购买苹果年度开发者证书公证，首次打开时若 macOS 弹出 **“已损坏，无法打开”** 或 **“无法验证开发者”**，打开「终端（Terminal）」粘贴运行一次以下命令解除系统隔离属性即可永久正常使用：
   ```bash
   xattr -cr /Applications/MuseLauncher.app
   ```
3. **跨系统同步账号配置**：可在 Windows 版左下角点击 JSON 搬家图标导出 `.json` 配置文件，在 Mac 版里一键导入，分组、彩色便利贴、到期日与偏好设置全部同步（不含 Cookie/密码，首次在 Mac 登录对应账号即可）。
