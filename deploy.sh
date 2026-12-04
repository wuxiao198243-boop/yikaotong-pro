#!/usr/bin/env bash
set -euo pipefail

# ==============================================================================
# 医考通 Pro · gh CLI 全自动构建发布脚本
# 功能：导入 HTML -> 自动建仓/推送 -> 自动开启 Pages -> 实时盯编译 -> 拉回 APK
# 兼容：Linux / macOS / Termux / WSL / Git Bash
# ==============================================================================

REPO_NAME="yikaotong-pro"
VISIBILITY="public"
HTML_SRC=""
COMMIT_MSG=""
WATCH_BUILD="true"
DOWNLOAD_DIR="./dist"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
RED='\033[0;31m'
NC='\033[0m'

info()  { echo -e "${CYAN}[INFO]${NC} $*"; }
ok()    { echo -e "${GREEN}[OK]${NC} $*"; }
warn()  { echo -e "${YELLOW}[WARN]${NC} $*"; }
err()   { echo -e "${RED}[ERROR]${NC} $*" >&2; }

show_help() {
  cat <<'EOF'
用法：
  ./deploy.sh [选项]

常用示例：
  1) 首次建仓并一键出包（自动导入你导出的 HTML）：
     ./deploy.sh --html ~/Downloads/yikaotong_pro.html

  2) 自定义仓库名或设为私有仓库：
     ./deploy.sh --html ./yikaotong_pro.html --repo my-med-exam --private

  3) 后续更新题库/代码后一键发版并下载最新 APK：
     ./deploy.sh --msg "新增20道儿科高频题"

  4) 只推送不等待云端编译：
     ./deploy.sh --no-watch

选项说明：
  --html <路径>      自动将该 HTML 文件复制覆盖到 www/index.html
  --repo <名称>      指定首次创建的 GitHub 仓库名（默认: yikaotong-pro）
  --public           首次创建为公开仓库（默认，支持免费 GitHub Pages 与免登录 APK 直链）
  --private          首次创建为私有仓库（仅本人登录后下载 APK）
  --msg <说明>       指定本次 Git 提交说明
  --no-watch         推送后直接退出，不阻塞等待云端编译与下载 APK
  -h, --help         查看帮助
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --html)
      HTML_SRC="${2:-}"
      shift 2
      ;;
    --repo)
      REPO_NAME="${2:-}"
      shift 2
      ;;
    --public)
      VISIBILITY="public"
      shift
      ;;
    --private)
      VISIBILITY="private"
      shift
      ;;
    --msg)
      COMMIT_MSG="${2:-}"
      shift 2
      ;;
    --no-watch)
      WATCH_BUILD="false"
      shift
      ;;
    -h|--help)
      show_help
      exit 0
      ;;
    *)
      err "未知参数: $1"
      show_help
      exit 1
      ;;
  esac
done

# 切换到脚本所在工程根目录
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

# 1. 检查依赖工具
check_tool() {
  local cmd="$1"
  if ! command -v "$cmd" >/dev/null 2>&1; then
    err "未检测到 $cmd，请先安装："
    if command -v pkg >/dev/null 2>&1; then
      echo "  Termux:        pkg install -y git gh"
    elif command -v apt-get >/dev/null 2>&1; then
      echo "  Ubuntu/Debian: sudo apt update && sudo apt install -y git gh"
    elif command -v brew >/dev/null 2>&1; then
      echo "  macOS:         brew install git gh"
    else
      echo "  请前往 https://cli.github.com/ 安装 GitHub CLI (gh) 与 Git"
    fi
    exit 1
  fi
}

check_tool git
check_tool gh

# 2. 检查 GitHub CLI 登录状态
if ! gh auth status >/dev/null 2>&1; then
  warn "检测到 gh 尚未登录 GitHub，现在启动交互式登录..."
  gh auth login
fi

# 自动配置 git 使用 gh 的 HTTPS 凭据，避免 push 时反复输密码
gh auth setup-git >/dev/null 2>&1 || true

GH_USER="$(gh api user --jq '.login')"
if [[ -z "$GH_USER" ]]; then
  err "无法获取当前 GitHub 用户名，请检查网络或重新执行 gh auth login"
  exit 1
fi
ok "已登录 GitHub 账号：${GH_USER}"

# 3. 导入主程序 HTML（若通过 --html 指定）
if [[ -n "$HTML_SRC" ]]; then
  if [[ ! -f "$HTML_SRC" ]]; then
    err "找不到指定的 HTML 文件：$HTML_SRC"
    exit 1
  fi
  cp "$HTML_SRC" "./www/index.html"
  ok "已将 $(basename "$HTML_SRC") 覆盖写入 www/index.html"
fi

# 检查 www/index.html 是否还是占位页
if grep -q "医考通 Pro · 待替换主文件" "./www/index.html" 2>/dev/null; then
  warn "当前 www/index.html 仍是占位模板文件！"
  read -r -p "是否仍要继续推送测试流程？[y/N] " ans
  if [[ ! "$ans" =~ ^[Yy]$ ]]; then
    info "已取消。请先用 --html 传入导出的 yikaotong_pro.html，例如："
    echo "  ./deploy.sh --html /路径/yikaotong_pro.html"
    exit 0
  fi
fi

# 4. 确保本地 Git 用户信息已配置（防止全新 VPS/Termux 报错）
if [[ -z "$(git config --get user.name || true)" ]]; then
  git config user.name "$GH_USER"
fi
if [[ -z "$(git config --get user.email || true)" ]]; then
  git config user.email "${GH_USER}@users.noreply.github.com"
fi

# 5. 初始化仓库与首次/增量提交
if [[ ! -d ".git" ]]; then
  info "初始化本地 Git 仓库..."
  git init -q
  git branch -M main
fi

if [[ -z "$COMMIT_MSG" ]]; then
  COMMIT_MSG="release: 更新医考通Pro ($(date '+%Y-%m-%d %H:%M'))"
fi

git add -A
HAS_NEW_COMMIT="false"
if ! git diff --cached --quiet; then
  git commit -m "$COMMIT_MSG"
  HAS_NEW_COMMIT="true"
  ok "已创建本地提交：$COMMIT_MSG"
else
  info "本地文件无新增改动。"
fi

# 6. 自动创建或关联远程 GitHub 仓库并推送
FULL_REPO=""
if git remote get-url origin >/dev/null 2>&1; then
  ORIGIN_URL="$(git remote get-url origin)"
  # 从 HTTPS 或 SSH 地址解析 owner/repo
  FULL_REPO="$(echo "$ORIGIN_URL" | sed -E 's#(https?://github\.com/|git@github\.com:)##; s#\.git$##')"
  info "检测到已绑定远程仓库：${FULL_REPO}"
  if [[ "$HAS_NEW_COMMIT" == "true" ]]; then
    git push -u origin main
    ok "代码已推送到 ${FULL_REPO} (main)"
  else
    git push -u origin main >/dev/null 2>&1 || true
  fi
else
  FULL_REPO="${GH_USER}/${REPO_NAME}"
  if gh repo view "$FULL_REPO" >/dev/null 2>&1; then
    warn "远程仓库 ${FULL_REPO} 已存在，直接关联并推送..."
    git remote add origin "https://github.com/${FULL_REPO}.git"
    git push -u origin main
  else
    info "正在自动创建 GitHub 仓库：${FULL_REPO} (${VISIBILITY})..."
    gh repo create "$FULL_REPO" "--${VISIBILITY}" --source=. --remote=origin --push
  fi
  ok "仓库准备完毕并已完成首次推送：https://github.com/${FULL_REPO}"
fi

# 7. 尝试自动启用 GitHub Pages（GitHub Actions 部署模式）
if [[ "$VISIBILITY" == "public" ]]; then
  gh api -X POST "repos/${FULL_REPO}/pages" -f build_type=workflow >/dev/null 2>&1 || true
fi

# 若本次没有新提交，提供手动触发云端重新编译选项
if [[ "$HAS_NEW_COMMIT" == "false" ]]; then
  info "触发 GitHub Actions 手动构建 (build-apk.yml)..."
  gh workflow run build-apk.yml -R "$FULL_REPO"
fi

if [[ "$WATCH_BUILD" != "true" ]]; then
  ok "推送完成！可前往查看进度：https://github.com/${FULL_REPO}/actions"
  exit 0
fi

# 8. 轮询定位刚触发的 Android 编译任务并实时监控
HEAD_SHA="$(git rev-parse HEAD)"
info "等待 GitHub Actions 启动安卓打包任务 (Commit: ${HEAD_SHA:0:7})..."

RUN_ID=""
for i in $(seq 1 20); do
  RUN_ID="$(gh run list -R "$FULL_REPO" --workflow=build-apk.yml --limit 5 \
    --json databaseId,headSha,status \
    --jq ".[] | select(.headSha == \"${HEAD_SHA}\") | .databaseId" | head -n 1 || true)"
  if [[ -n "$RUN_ID" ]]; then
    break
  fi
  sleep 3
done

if [[ -z "$RUN_ID" ]]; then
  # 兜底取最新一条
  RUN_ID="$(gh run list -R "$FULL_REPO" --workflow=build-apk.yml --limit 1 --json databaseId --jq '.[0].databaseId' || true)"
fi

if [[ -z "$RUN_ID" ]]; then
  warn "暂未检索到构建任务，请稍后手动查看：https://github.com/${FULL_REPO}/actions"
  exit 0
fi

info "已锁定构建任务 #${RUN_ID}，开始实时同步云端编译日志（通常耗时 3~5 分钟）..."
gh run watch "$RUN_ID" -R "$FULL_REPO" --exit-status

ok "云端 Android APK 编译并发布成功！"

# 9. 自动拉回最新 APK 到本地 ./dist 目录
mkdir -p "$DOWNLOAD_DIR"
info "正在下载最新 APK 到 ${DOWNLOAD_DIR}/ ..."
if gh release download -R "$FULL_REPO" --pattern "yikaotong-pro-android.apk" --dir "$DOWNLOAD_DIR" --clobber >/dev/null 2>&1; then
  APK_FILE="${DOWNLOAD_DIR}/yikaotong-pro-android.apk"
else
  warn "Release 拉取重试中，切换从 Artifact 下载..."
  gh run download "$RUN_ID" -R "$FULL_REPO" -n "yikaotong-pro-android-apk" -D "$DOWNLOAD_DIR"
  APK_FILE="${DOWNLOAD_DIR}/yikaotong-pro-android.apk"
fi

APK_SIZE="$(du -h "$APK_FILE" 2>/dev/null | cut -f1 || echo '未知')"
OWNER_LOWER="$(echo "${FULL_REPO%%/*}" | tr '[:upper:]' '[:lower:]')"
REPO_ONLY="${FULL_REPO#*/}"

echo ""
echo "======================================================================"
ok "全部流程已完成！"
echo "  📦 本地 APK 文件 : ${APK_FILE} (${APK_SIZE})"
echo "  🤖 安卓最新直链  : https://github.com/${FULL_REPO}/releases/latest/download/yikaotong-pro-android.apk"
echo "  🍎 苹果 PWA 地址 : https://${OWNER_LOWER}.github.io/${REPO_ONLY}/"
echo "  🌐 仓库主页      : https://github.com/${FULL_REPO}"
echo "======================================================================"
