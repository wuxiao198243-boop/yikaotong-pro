# 医考通 Pro 2026新考纲版 · `gh` CLI 全自动发版套件 (v2)

一条终端命令打通全流程：**导入 HTML → 自动建仓/推送 → 云端编译 APK → 自动发布 GitHub Release 固定直链 → 自动部署 iOS PWA → 自动把 APK 拉回本地 `./dist/`**。

---

## 首次环境准备（仅需 1 次）

安装 `git` 与 GitHub 官方工具 `gh`，并完成一次登录：

```bash
# Ubuntu / Debian / VPS
sudo apt update && sudo apt install -y git gh

# Termux (安卓手机)
pkg install -y git gh

# macOS
brew install git gh
```

执行登录（按提示用浏览器或设备码授权即可）：

```bash
gh auth login
```

---

## 一键建仓、编译并下载 APK

解压后进入 `yikaotong-pro-app` 目录，运行：

```bash
chmod +x deploy.sh
./deploy.sh --html /你的路径/yikaotong_pro.html
```

脚本会自动完成以下全部操作：
1. 将导出的 `yikaotong_pro.html` 复制到 `www/index.html`；
2. 在你的 GitHub 账号下自动创建 `yikaotong-pro` 仓库并推送代码；
3. 自动启用 GitHub Pages，部署苹果手机免重签 PWA 链接；
4. 终端实时显示云端 Gradle 编译进度（约 3～5 分钟）；
5. 编译成功后自动发布 **GitHub Release**，并将最新安装包拉回到 `./dist/yikaotong-pro-android.apk`。

---

## 日常更新题库 / 改版发版

以后更新了 `www/index.html`（或导出了新版 HTML），只需再跑一条命令：

```bash
# 方式 A：直接导入新版 HTML 并发版
./deploy.sh --html ~/Downloads/yikaotong_pro.html --msg "扩充儿科与中医经典题库"

# 方式 B：已直接修改了 www/index.html
./deploy.sh --msg "修复错题本显示"

# 方式 C：只推送不等待编译
./deploy.sh --no-watch
```

---

## 发版产物固定地址

* **Android 最新版永久直链**（公开仓库可直接发微信/浏览器点击下载，覆盖安装保留刷题数据）：
  `https://github.com/<你的用户名>/<仓库名>/releases/latest/download/yikaotong-pro-android.apk`
* **iOS / Web PWA 地址**（iPhone 用 Safari 打开 → 分享 → 添加到主屏幕）：
  `https://<你的用户名>.github.io/<仓库名>/`
