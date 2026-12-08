# 医考通 Pro · 2026 医师资格考试刷题（v2）

单文件 HTML 应用（PWA + Capacitor APK）。**构建产物不依赖任何运行时 CDN**，离线可用；作答记录全部保存在本机浏览器，不上传服务器。

## v2 相对 v1 的变化

| 项目 | v1 | v2 |
|---|---|---|
| 样式 | `cdn.tailwindcss.com` 运行时加载 | Tailwind 本地编译并内联（离线不崩样式） |
| 题库 | 硬编码在 100KB HTML 里，手工维护 | `src/bank.json`，构建时门禁校验后注入 |
| AI 功能 | 空 Key + 不可达的 Gemini 端点，必然失败 | 内置服务端通道（客户端零密钥）+ 可切自带 Key |
| 日期 | `new Date('YYYY-MM-DD')` 按 UTC 解析，可能差一天 | 本地解析 `parseYmd`，另含过期态文案 |
| 导航 | 5 tab 中「题库/AI」与「我的」混在一起 | 首页 / 刷题 / 模考 / 错题 / 我的，设置独立 |
| 可访问性 | 次要灰字 2.88:1、蓝字叠蓝底 1:1 | 语义色分层（文字色/填充色），明暗双主题均 ≥4.5:1 |
| 布局 | 首屏横向溢出（scrollWidth 413 > 390） | 真实 390×844 视口巡检零溢出、零遮挡 |

## 目录结构

```
src/index.template.html      页面骨架（含 /*__CSS__*/ 与 /*__JS__*/ 占位）
src/css/app.css              @tailwind + 设计令牌 + 组件层
src/js/00-core.js            数据层：状态、迁移、统计、本地日期
src/js/10-ui.js              图标、Toast、Modal、Sheet、路由、主题
src/js/20-home.js … 70-me.js 五个主视图 + 答题 + 模考 + 错题 + 设置
src/js/90-boot.js            启动引导
src/bank.json                题库（60 题，四类别）
src/meta.json                考纲要点、考试日程、官方来源
scripts/build.js             门禁 → 拼装 → 编译 CSS → 内联 → 写 build hash
scripts/visual.js            移动视口巡检：溢出/遮挡/点击目标/对比度
scripts/e2e.js               端到端功能断言（含真实 AI 调用）
scripts/shots.js             生成交付截图（明暗双主题）
```

## 本地开发

```bash
npm ci
npm run build          # 输出 www/index.html + www/build.json
npx serve www -l 5173  # 或任意静态服务器
```

构建成功会打印：

```
✅ 题库校验通过：60 题 / 4 类别 / 新增考点 17 题
✅ 产物：www/index.html  195.9 KB  build=cfcbe5ac42
```

### 题库门禁

`scripts/build.js` 会逐题校验，任一不通过即构建失败：唯一 `id`、必填字段非空、选项恰好 5 个且不重复、`answer` 在 0–4、`category` 在 `meta.json` 的类别内。改题库只需编辑 `src/bank.json`，不要手改 `www/index.html`。

### 验收

```bash
node scripts/visual.js                 # 8 页面 × 明暗，输出溢出/对比度/点击目标
node scripts/e2e.js                    # 24 项功能断言；内置 AI 走真实网络
node scripts/shots.js http://127.0.0.1:5199/index.html   # 生成 shots/
```

> 布局必须用真实设备视口（`puppeteer-core` + `deviceScaleFactor`）。`msedge --window-size=390,844` 的实际布局视口仍约 500px，会伪造出「右侧被裁」的假象。

## AI 通道

默认走**内置免费通道**，无需配置即可在答题页使用「AI 深度讲解 / 易混鉴别」。服务端固定模型与额度上限，密钥不下发客户端；每 IP 每小时 40 次。

想用自己的模型：「我的 → AI 讲解通道 → 用自己的 Key」，填 Base URL / 模型名 / API Key（兼容 OpenAI 协议，如 DeepSeek、通义千问、Kimi）。密钥只存本机 localStorage。

服务端（VPS，`deploy/ykt-ai/app.py`，仅 stdlib）：

```bash
# /etc/ykt-ai.env  (chmod 600)
YKT_KEY=<网关 Key>
YKT_GATEWAY=http://127.0.0.1:3065/v1/chat/completions
YKT_MODEL=deepseek-v4.1-flash
YKT_PORT=8898
YKT_PER_HOUR=40
YKT_MAX_TOKENS=900
```

nginx 侧需 `proxy_hide_header` 去掉上游 CORS 头，否则重复头会被浏览器判定为非法并拒绝请求。

## 发布与产物

推送到 `main` 后由 GitHub Actions 自动完成：

1. **构建并发布 Android APK**（`.github/workflows/build-apk.yml`）→ Release 固定直链：
   `https://github.com/<owner>/yikaotong-pro/releases/latest/download/yikaotong-pro-android.apk`
   > 更新请直接覆盖安装，**不要先卸载**，否则清空本地刷题记录。
2. **部署 iOS / Web PWA**（`.github/workflows/deploy-pages.yml`）→
   `https://<owner>.github.io/yikaotong-pro/`（iPhone 用 Safari 打开 → 分享 → 添加到主屏幕）

两个 workflow 都会先 `npm ci && npm run build`，并断言产物里不含 `cdn.tailwindcss.com`。

`deploy.sh` 是 v1 遗留的一键建仓脚本，v2 起不再需要，仅作兼容保留。

## 数据与隐私

作答、错题、收藏、笔记、自定义题库全部写入 `localStorage`（键 `ykt_v2`）。首次启动会自动迁移 v1 的 `yikaotong_pro_2026_v2` 记录（类别、级别、外观、历史、错题、收藏、笔记、打卡）。换设备请用「我的 → 导出备份」，不会上传任何个人信息。

## 内容依据

题目与考纲说明依据公开大纲与现行法规整理，仅用于学习参考，不作为临床诊疗依据：

- 《传染病防治法》（2025 年 4 月 30 日第二次修订，2025 年 9 月 1 日施行，法定传染病 40 种：甲类 2、乙类 27、丙类 11）
- 国家卫健委医师资格考试委员会公告（2026 年第 1 号）
- 2026 年医学综合考试第一试：临床执业 8 月 22 日下午起，临床助理 8 月 21 日；执业合格线 360 分、助理 180 分
- 临床现行考纲为 2024 年版（新增第五部分《中医学基础》，适用 2026 年考试）
