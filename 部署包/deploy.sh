#!/usr/bin/env bash
# =====================================================================
#  浑源志 · 一键部署到 VPS
# ---------------------------------------------------------------------
#  用法（在 Git Bash 或 WSL 里，从任意位置都行）：
#    ./deploy.sh              打包「网站」文件夹 → 传到服务器 → 备份旧版 → 解压新版
#    ./deploy.sh --no-pack    不重新打包，直接传现有的 部署包/hunyuan-site.tar.gz
#    ./deploy.sh --rollback   服务器上退回到上一次的备份
#
#  第一次用之前，把下面三行改成你自己的（或者用同名环境变量传进来）。
# =====================================================================
set -euo pipefail

VPS_HOST="${VPS_HOST:-你的VPS地址}"        # 例如 123.45.67.89 或 papasworkshop.online
VPS_USER="${VPS_USER:-root}"               # 登录用户；不是 root 的话，服务器上要能用 sudo
REMOTE_DIR="${REMOTE_DIR:-}"               # 网站在服务器上的目录；留空 = 自动从 nginx 配置里找 hunyuan 站点
SITE_URL="${SITE_URL:-https://hunyuan.papasworkshop.online}"
KEEP_BACKUPS=3                             # 服务器上保留几份旧版备份

# ---------------------------------------------------------------------
HERE="$(cd "$(dirname "$0")" && pwd)"      # 部署包 文件夹
ROOT="$(cd "$HERE/.." && pwd)"             # 浑源志 根目录
SITE="$ROOT/网站"
PKG="$HERE/hunyuan-site.tar.gz"
TARGET="$VPS_USER@$VPS_HOST"

say()  { printf '\n\033[1;33m▶ %s\033[0m\n' "$*"; }
die()  { printf '\n\033[1;31m✘ %s\033[0m\n' "$*" >&2; exit 1; }

[[ "$VPS_HOST" == "你的VPS地址" ]] && die "先打开 deploy.sh，把 VPS_HOST 改成你的服务器地址"

# 服务器上执行的公共开头：找网站目录、决定要不要 sudo
REMOTE_PRELUDE='
set -euo pipefail
SUDO=""; [ "$(id -u)" -ne 0 ] && SUDO="sudo"
if [ -z "${REMOTE_DIR:-}" ]; then
  CONF=$($SUDO grep -rl "hunyuan" /etc/nginx/sites-enabled/ /etc/nginx/conf.d/ 2>/dev/null | head -1 || true)
  [ -n "$CONF" ] || { echo "✘ nginx 配置里没找到 hunyuan 站点。第一次上线要先配好 nginx，或者在 deploy.sh 里填 REMOTE_DIR"; exit 1; }
  REMOTE_DIR=$($SUDO grep -hoE "^\s*root\s+[^;]+" "$CONF" | head -1 | awk "{print \$2}")
  [ -n "$REMOTE_DIR" ] || { echo "✘ 在 $CONF 里没找到 root 那一行，请在 deploy.sh 里填 REMOTE_DIR"; exit 1; }
  echo "  网站目录（从 $CONF 读到）：$REMOTE_DIR"
fi
'

# ---------------------------------------------------------------------
if [[ "${1:-}" == "--rollback" ]]; then
  say "退回到服务器上最近一次的备份"
  ssh "$TARGET" "REMOTE_DIR='$REMOTE_DIR' KEEP=$KEEP_BACKUPS bash -s" <<EOS
$REMOTE_PRELUDE
LAST=\$(ls -dt "\${REMOTE_DIR}"_bak_* 2>/dev/null | head -1 || true)
[ -n "\$LAST" ] || { echo "✘ 没有找到备份"; exit 1; }
echo "  用 \$LAST 替换 \$REMOTE_DIR"
\$SUDO rm -rf "\$REMOTE_DIR"
\$SUDO mv "\$LAST" "\$REMOTE_DIR"
echo "✔ 已退回"
EOS
  exit 0
fi

# ---------------------------------------------------------------------
if [[ "${1:-}" != "--no-pack" ]]; then
  say "1/4 打包「网站」文件夹（不含源码和本地预览工具）"
  [[ -d "$SITE" ]] || die "找不到 $SITE"
  [[ -f "$PKG" ]] && mv -f "$PKG" "$HERE/hunyuan-site_上一版.tar.gz"
  tar --exclude='./龟城3D源码' --exclude='./server.mjs' --exclude='./启动本地预览.bat' --exclude='./说明.md' \
      -czf "$PKG" -C "$SITE" .
  echo "  $(du -h "$PKG" | cut -f1)  $PKG"
else
  [[ -f "$PKG" ]] || die "没有现成的包：$PKG"
fi

say "2/4 上传到 $TARGET:/tmp/"
scp "$PKG" "$TARGET:/tmp/hunyuan-site.tar.gz"

say "3/4 服务器上：备份旧版、解压新版"
ssh "$TARGET" "REMOTE_DIR='$REMOTE_DIR' KEEP=$KEEP_BACKUPS bash -s" <<EOS
$REMOTE_PRELUDE
STAMP=\$(date +%Y%m%d-%H%M)
if [ -d "\$REMOTE_DIR" ]; then
  \$SUDO cp -a "\$REMOTE_DIR" "\${REMOTE_DIR}_bak_\$STAMP"
  echo "  旧版备份：\${REMOTE_DIR}_bak_\$STAMP"
else
  \$SUDO mkdir -p "\$REMOTE_DIR"
fi
\$SUDO tar -xzf /tmp/hunyuan-site.tar.gz -C "\$REMOTE_DIR"
for U in www-data nginx; do if id \$U >/dev/null 2>&1; then \$SUDO chown -R \$U:\$U "\$REMOTE_DIR"; break; fi; done
command -v restorecon >/dev/null 2>&1 && \$SUDO restorecon -R "\$REMOTE_DIR" || true   # CentOS/Alma/Rocky 开着 SELinux 时，文件要有网页可读的标签
rm -f /tmp/hunyuan-site.tar.gz
# 只留最近几份备份
ls -dt "\${REMOTE_DIR}"_bak_* 2>/dev/null | tail -n +\$((KEEP + 1)) | xargs -r \$SUDO rm -rf
echo "  现有备份：\$(ls -d "\${REMOTE_DIR}"_bak_* 2>/dev/null | wc -l) 份"
EOS

say "4/4 检查网站能不能打开"
if command -v curl >/dev/null 2>&1; then
  CODE=$(curl -s -o /dev/null -w '%{http_code}' "$SITE_URL/" || echo "000")
  if [[ "$CODE" == "200" ]]; then echo "  ✔ $SITE_URL 返回 200"; else echo "  ⚠ $SITE_URL 返回 $CODE，去浏览器里看看"; fi
fi

printf '\n\033[1;32m✔ 部署完成。打开 3D 龟城时按一次 Ctrl+F5，确保拿到新文件。\033[0m\n'
echo "  出问题想退回：./deploy.sh --rollback"
