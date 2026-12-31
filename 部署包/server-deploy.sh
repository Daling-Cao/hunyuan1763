#!/bin/bash
# =====================================================================
#  浑源 1763 · 服务器上一键更新（和 kids-academy 一样：git pull → 构建 → 上线）
# ---------------------------------------------------------------------
#  在 VPS 上运行（第一次怎么装见 docs/部署.md「方式二」）：
#    /var/www/hunyuan1763/部署包/server-deploy.sh             拉最新 main、构建、上线
#    /var/www/hunyuan1763/部署包/server-deploy.sh --rollback  退回上一次上线前的版本
#    /var/www/hunyuan1763/部署包/server-deploy.sh --if-changed  GitHub 上有新版本才更新，没有就什么都不做
#    sudo /var/www/hunyuan1763/部署包/server-deploy.sh --install-cron
#                                     装定时任务：每天 0 点（德国时间）自动跑一次 --if-changed
#  也可以在自己电脑上一句话远程运行：
#    ssh root@你的VPS /var/www/hunyuan1763/部署包/server-deploy.sh
#
#  不动 nginx：网站照旧是 /var/www/hunyuan 里的静态文件。
#  仓库里没有的东西（qingyuan/*.jpg 照片等）上线时会保留，不会被删掉。
# =====================================================================

main() {
set -euo pipefail

REPO_DIR="${REPO_DIR:-/var/www/hunyuan1763}"     # git 仓库（源码）
WEB_DIR="${WEB_DIR:-/var/www/hunyuan}"           # nginx 的 root（网站）
BACKUP_DIR="${BACKUP_DIR:-/var/backups/hunyuan}"
BRANCH="${BRANCH:-main}"
KEEP=5                                           # 保留几份旧版备份
# 只在服务器上、不在仓库里的文件（相对网站目录，可以用 *）：上线时从旧版带过来
PROTECT=('qingyuan/*.jpg')

CRON_TIME="${CRON_TIME:-0 0 * * *}"             # 定时任务：每天 0 点
CRON_TZ_NAME="${CRON_TZ_NAME:-Europe/Berlin}"    # 按德国时间算 0 点
LOG="${LOG:-/var/log/hunyuan-deploy.log}"
STATE="$BACKUP_DIR/deployed-commit"              # 记着现在网站上是哪个版本

if [ -t 1 ]; then say() { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }; die() { printf '\n\033[1;31m✘ %s\033[0m\n' "$*" >&2; exit 1; }
else say() { echo "[$(date '+%F %T')] ▶ $*"; }; die() { echo "[$(date '+%F %T')] ✘ $*" >&2; exit 1; }; fi   # 定时任务写日志：不要颜色，带时间
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
STAMP=$(date +%Y%m%d_%H%M%S)
SELF="$REPO_DIR/部署包/server-deploy.sh"

# ── 安装定时任务 ─────────────────────────────────────────────────────
if [ "${1:-}" = "--install-cron" ]; then
  [ "$(id -u)" -eq 0 ] || die "请用 sudo 运行：sudo $SELF --install-cron"
  command -v crontab >/dev/null || { dnf install -y cronie || apt-get install -y cron; }
  systemctl enable --now crond 2>/dev/null || systemctl enable --now cron 2>/dev/null || true
  touch "$LOG"
  ( crontab -l 2>/dev/null | grep -v 'server-deploy.sh --if-changed' | grep -v '^CRON_TZ=' || true
    echo "CRON_TZ=$CRON_TZ_NAME"
    echo "$CRON_TIME $SELF --if-changed >> $LOG 2>&1" ) | crontab -
  echo "✅ 已装好：每天 0 点（$CRON_TZ_NAME）检查一次，有新版本才更新。"
  echo "   查看：sudo crontab -l    日志：tail -50 $LOG"
  echo "   取消：sudo crontab -l | grep -v server-deploy.sh | sudo crontab -"
  exit 0
fi
IF_CHANGED=0; [ "${1:-}" = "--if-changed" ] && IF_CHANGED=1

# ── 退回上一版 ─────────────────────────────────────────────────────
if [ "${1:-}" = "--rollback" ]; then
  LAST=$(ls -t "$BACKUP_DIR"/site_*.tar.gz 2>/dev/null | head -1 || true)
  [ -n "$LAST" ] || die "没有找到备份（$BACKUP_DIR）"
  say "用 $LAST 退回"
  $SUDO rm -rf "$WEB_DIR.new"; $SUDO mkdir -p "$WEB_DIR.new"; $SUDO tar -xzf "$LAST" -C "$WEB_DIR.new"
  $SUDO rm -rf "$WEB_DIR.old"; $SUDO mv "$WEB_DIR" "$WEB_DIR.old"; $SUDO mv "$WEB_DIR.new" "$WEB_DIR"; $SUDO rm -rf "$WEB_DIR.old"
  command -v restorecon >/dev/null && $SUDO restorecon -R "$WEB_DIR" || true
  echo "✅ 已退回（GitHub 上出新版本之前，定时任务不会再把刚才那个版本装回去）"; exit 0
fi

# ── 0. 检查工具 ──────────────────────────────────────────────────────
exec 9>/tmp/hunyuan-deploy.lock; flock -n 9 || die "已经有一个更新在跑了"
[ -d "$REPO_DIR/.git" ] || die "$REPO_DIR 不是 git 仓库，先按 docs/部署.md 克隆"
# 定时任务以 root 运行时：git、npm、构建都换成仓库主人（装 nvm 的那个用户）来跑，不在仓库里留下 root 的文件
AS=(); OHOME="$HOME"
if [ "$(id -u)" -eq 0 ]; then
  OWNER=$(stat -c %U "$REPO_DIR")
  [ "$OWNER" != root ] && OHOME=$(getent passwd "$OWNER" | cut -d: -f6)
fi
# ssh 远程运行、定时任务里 nvm 都不会自动加载，这里自己找
if ! command -v node >/dev/null; then
  for d in "${NVM_DIR:-}" "$OHOME/.nvm" "$HOME/.nvm" /root/.nvm /home/*/.nvm; do [ -n "$d" ] && [ -s "$d/nvm.sh" ] && { export NVM_DIR="$d"; . "$d/nvm.sh"; break; }; done
fi
[ "$OHOME" != "$HOME" ] && AS=(runuser -u "$OWNER" -- env HOME="$OHOME" PATH="$PATH")
command -v node >/dev/null || die "找不到 node（需要 18 以上，kids-academy 用的 nvm 那个就行）"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || die "node 版本太旧：$(node -v)，需要 18 以上"

# ── 1. 拉最新代码 ────────────────────────────────────────────────────
say "1/4 拉取最新代码（$BRANCH）"
cd "$REPO_DIR"
${AS[@]+"${AS[@]}"} git fetch --quiet origin "$BRANCH"
NEW=$(${AS[@]+"${AS[@]}"} git rev-parse "origin/$BRANCH")
if [ "$IF_CHANGED" = 1 ] && [ -f "$STATE" ] && [ "$(cat "$STATE")" = "$NEW" ]; then
  echo "[$(date '+%F %T')] 没有新版本（${NEW:0:7}），这次不更新"; exit 0
fi
${AS[@]+"${AS[@]}"} git reset --quiet --hard "origin/$BRANCH"   # 构建会改 template.html 里的版本号，这里直接对齐远端
${AS[@]+"${AS[@]}"} git log -1 --format='  %h  %s  (%cr)'

# ── 2. 安装依赖、构建 ────────────────────────────────────────────────
say "2/4 构建龟城3D（GLB 模型 + 页面）"
cd "$REPO_DIR/网站/龟城3D源码"
${AS[@]+"${AS[@]}"} npm ci --no-audit --no-fund --loglevel=error
${AS[@]+"${AS[@]}"} node build.mjs 2>&1 | grep -v 'GLTFExporter' | tail -3

# ── 3. 组装网站（仓库里的 网站/ + 构建出来的页面和模型）──────────────
say "3/4 组装网站"
STAGE=$(mktemp -d)
cp -a "$REPO_DIR/网站/." "$STAGE/"
rm -rf "$STAGE/龟城3D源码" "$STAGE/server.mjs" "$STAGE/启动本地预览.bat" "$STAGE/说明.md" "$STAGE/models"
cp dist/龟城3D.html dist/文庙.html dist/文庙复原说明.html dist/hist.js "$STAGE/"
cp -a dist/models "$STAGE/models"
[ -f "$STAGE/index.html" ] && [ -f "$STAGE/龟城3D.html" ] || die "组装出来的网站不完整，没有上线"
echo "  $(du -sh "$STAGE" | cut -f1)"

# ── 4. 备份旧版、上线 ────────────────────────────────────────────────
say "4/4 备份旧版、上线到 $WEB_DIR"
$SUDO mkdir -p "$BACKUP_DIR" "$WEB_DIR"
$SUDO tar -czf "$BACKUP_DIR/site_$STAMP.tar.gz" -C "$WEB_DIR" .
ls -t "$BACKUP_DIR"/site_*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r $SUDO rm -f
( cd "$WEB_DIR" && for g in "${PROTECT[@]}"; do for f in $g; do [ -e "$f" ] && [ ! -e "$STAGE/$f" ] && cp -a --parents "$f" "$STAGE/"; done; done ) || true
# 新版先放在旁边，准备好了再一下换过去（换的瞬间网站不会缺文件）
$SUDO rm -rf "$WEB_DIR.new" "$WEB_DIR.old"
$SUDO cp -a "$STAGE" "$WEB_DIR.new"
$SUDO chmod -R a+rX "$WEB_DIR.new"
command -v restorecon >/dev/null && $SUDO restorecon -R "$WEB_DIR.new" || true   # Rocky 9 的 SELinux：让 nginx 能读
$SUDO mv "$WEB_DIR" "$WEB_DIR.old" && $SUDO mv "$WEB_DIR.new" "$WEB_DIR" && $SUDO rm -rf "$WEB_DIR.old"
command -v restorecon >/dev/null && $SUDO restorecon -R "$WEB_DIR" || true
rm -rf "$STAGE"
echo "$NEW" | $SUDO tee "$STATE" >/dev/null

echo
echo "✅ 上线完成：$(cd "$REPO_DIR" && ${AS[@]+"${AS[@]}"} git log -1 --format='%h %s')"
echo "   旧版备份：$BACKUP_DIR/site_$STAMP.tar.gz（出问题就加 --rollback 退回）"
}

main "$@"; exit   # 整个脚本先读完再执行：git reset 更新这个文件本身时不会出错
