#!/bin/bash
# E1/AC-1 (ma-album-s03): bản build mới từ ~/dev/openclaw —
#   1) test album (extractAlbumMeta các tập khoá + normalize) qua vitest;
#   2) build plugin zalouser đơn lẻ (khuôn 22/10: buildPluginNpmRuntime) — CHỈ khi nguồn extension mới hơn dist đã có
#      (GS 02/12: không build thêm ở ~/dev/openclaw ngoài lần đã làm; dist hiện có là bản build sau khi link
#      @openclaw/normalization-core, xem runbook-openclaw-hook mục build);
#   3) dist build mới chứa albumMeta (monitor) + extractAlbumMeta (zalo-js);
#   3b) dist không import gói @openclaw/* nào ra ngoài (runtime phát hành không có các gói đó — S4 vòng 2: dist build khi
#       node_modules gốc của ~/dev/openclaw thiếu link @openclaw/normalization-core import trần, monitor không nạp được).
# Vế «album không mention: hook 1 lần, dispatch 0» (monitor.group-gating.test.ts) là E1b, khai không chạy (GS 02/12):
# bản checkout ~/dev/openclaw không chạy được test đó; đo sau khởi động lại theo lời giao triển khai cho ZV.
# Chế độ chỉ kiểm dist (để chứng minh bước 3/3b đỏ được, không đụng ~/dev/openclaw): E1_CHI_KIEM_DIST=<thư mục dist>.
set -uo pipefail
OC="${OPENCLAW_SRC:-$HOME/dev/openclaw}"
kiem_dist() { # $1 = thư mục dist
  local D="$1" MON ZJS NGOAI
  echo "== E1.3 dist mới chứa mã album"
  MON=$(ls "$D"/.setup/monitor-*.mjs 2>/dev/null | head -1)
  ZJS=$(ls "$D"/.setup/zalo-js-*.mjs 2>/dev/null | head -1)
  [ -n "$MON" ] && grep -q "albumMeta" "$MON" || { echo "E1 FAIL: monitor dist không có albumMeta"; return 1; }
  [ -n "$ZJS" ] && grep -q "extractAlbumMeta\|albumMeta" "$ZJS" || { echo "E1 FAIL: zalo-js dist không có album"; return 1; }
  NGOAI=$(grep -rhoE "from \"@openclaw/[a-z0-9-]+" "$D" | sort -u)
  [ -n "$NGOAI" ] && { echo "E1 FAIL: dist import gói @openclaw ra ngoài (runtime không có): $NGOAI — xem runbook-openclaw-hook mục build"; return 1; }
  echo "dist OK: $(basename "$MON") · không import @openclaw/* ra ngoài"
}
if [ -n "${E1_CHI_KIEM_DIST:-}" ]; then kiem_dist "$E1_CHI_KIEM_DIST" || exit 1; echo "E1 PASS (chỉ kiểm dist)"; exit 0; fi
cd "$OC/extensions/zalouser" || exit 2

echo "== E1.1 test album (vitest)"
npx vitest run src/zalo-js.album.test.ts 2>&1 | tail -3
[ "${PIPESTATUS[0]}" -ne 0 ] && { echo "E1 FAIL: test album đỏ"; exit 1; }

echo "== E1.2 build plugin zalouser (buildPluginNpmRuntime)"
MOI=$( [ -d dist ] && find src package.json openclaw.plugin.json -newer dist/.setup -type f 2>/dev/null | head -1 )
if [ -d dist/.setup ] && [ -z "$MOI" ]; then echo "dist đã có, nguồn không mới hơn — không build lại"; else
node --import ../../scripts/tsx.mjs -e "
import { buildPluginNpmRuntime } from '$OC/scripts/lib/plugin-npm-runtime-build.mts';
const r = await buildPluginNpmRuntime({ repoRoot: '$OC', packageDir: 'extensions/zalouser', logLevel: 'error' });
if (!r) process.exit(1);
console.log('dist:', 'extensions/zalouser/dist');
" || { echo "E1 FAIL: build plugin"; exit 1; }
fi

kiem_dist dist || exit 1
echo "E1 PASS (vế group-gating là E1b, khai không chạy)"
