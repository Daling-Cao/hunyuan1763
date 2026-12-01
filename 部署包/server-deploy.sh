#!/bin/bash
# =====================================================================
#  浑源 1763 · 服务器上一键更新（和 kids-academy 一样：git pull → 构建 → 上线）
# ---------------------------------------------------------------------
#  在 VPS 上运行（第一次怎么装见 docs/部署.md「方式二」）：
#    /var/www/hunyuan1763/部署包/server-deploy.sh             拉最新 main、构建、上线
#    /var/www/hunyuan1763/部署包/server-deploy.sh --rollback  退回上一次上线前的版本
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

say() { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31m✘ %s\033[0m\n' "$*" >&2; exit 1; }
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
STAMP=$(date +%Y%m%d_%H%M%S)

# ── 退回上一版 ─────────────────────────────────────────────────────
if [ "${1:-}" = "--rollback" ]; then
  LAST=$(ls -t "$BACKUP_DIR"/site_*.tar.gz 2>/dev/null | head -1 || true)
  [ -n "$LAST" ] || die "没有找到备份（$BACKUP_DIR）"
  say "用 $LAST 退回"
  $SUDO rm -rf "$WEB_DIR.new"; $SUDO mkdir -p "$WEB_DIR.new"; $SUDO tar -xzf "$LAST" -C "$WEB_DIR.new"
  $SUDO rm -rf "$WEB_DIR.old"; $SUDO mv "$WEB_DIR" "$WEB_DIR.old"; $SUDO mv "$WEB_DIR.new" "$WEB_DIR"; $SUDO rm -rf "$WEB_DIR.old"
  command -v restorecon >/dev/null && $SUDO restorecon -R "$WEB_DIR" || true
  echo "✅ 已退回"; exit 0
fi

# ── 0. 检查工具 ──────────────────────────────────────────────────────
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"; [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"   # ssh 远程运行时 nvm 不会自动加载
command -v node >/dev/null || die "找不到 node（需要 18 以上，kids-academy 用的 nvm 那个就行）"
[ "$(node -p 'process.versions.node.split(".")[0]')" -ge 18 ] || die "node 版本太旧：$(node -v)，需要 18 以上"
[ -d "$REPO_DIR/.git" ] || die "$REPO_DIR 不是 git 仓库，先按 docs/部署.md 克隆"

# ── 1. 拉最新代码 ────────────────────────────────────────────────────
say "1/4 拉取最新代码（$BRANCH）"
cd "$REPO_DIR"
git fetch --quiet origin "$BRANCH"
git reset --quiet --hard "origin/$BRANCH"   # 构建会改 template.html 里的版本号，这里直接对齐远端
git log -1 --format='  %h  %s  (%cr)'

# ── 2. 安装依赖、构建 ────────────────────────────────────────────────
say "2/4 构建龟城3D（GLB 模型 + 页面）"
cd "$REPO_DIR/网站/龟城3D源码"
npm ci --no-audit --no-fund --loglevel=error
node build.mjs 2>&1 | grep -v 'GLTFExporter' | tail -3

# ── 3. 组装网站（仓库里的 网站/ + 构建出来的页面和模型）──────────────
say "3/4 组装网站"
STAGE=$(mktemp -d)
cp -a "$REPO_DIR/网站/." "$STAGE/"
rm -rf "$STAGE/龟城3D源码" "$STAGE/server.mjs" "$STAGE/启动本地预览.bat" "$STAGE/说明.md" "$STAGE/models"
cp dist/龟城3D.html dist/hist.js "$STAGE/"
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

echo
echo "✅ 上线完成：$(cd "$REPO_DIR" && git log -1 --format='%h %s')"
echo "   旧版备份：$BACKUP_DIR/site_$STAMP.tar.gz（出问题就加 --rollback 退回）"
}

main "$@"; exit   # 整个脚本先读完再执行：git reset 更新这个文件本身时不会出错
