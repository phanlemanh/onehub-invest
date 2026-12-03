#!/bin/bash
# E1/AC-1 (ma-album-s03): dựng extension từ TỆP .patch của kho (dung-tu-patch.sh: 568ed825b + .patch trong thư mục tạm), rồi
#   1) test album (extractAlbumMeta các tập khoá + normalize) qua vitest;
#   2) build plugin zalouser đơn lẻ (khuôn 22/10: buildPluginNpmRuntime) trong bản chép, không ghi vào ~/dev/openclaw;
#   3) dist build ra chứa albumMeta (monitor) + extractAlbumMeta (zalo-js);
#   3b) dist không import gói @openclaw/* nào ra ngoài (runtime phát hành không có các gói đó — S4 vòng 2).
# Sửa .patch hỏng hay gỡ mã album khỏi .patch thì đỏ, dù checkout ~/dev/openclaw vẫn còn mã đó (S4 vòng 2, finding AC-10).
# Vế «album không mention: hook 1 lần, dispatch 0» (monitor.group-gating.test.ts) là E1b, khai không chạy (GS 02/12):
# bản checkout ~/dev/openclaw không chạy được test đó; đo sau khởi động lại theo lời giao triển khai cho ZV.
# Chế độ chỉ kiểm dist (để chứng minh bước 3/3b đỏ được): E1_CHI_KIEM_DIST=<thư mục dist>.
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
. "$HERE/dung-tu-patch.sh"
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
T="$(tam_that mas3-e1)" || { echo "E1 FAIL: không tạo được thư mục tạm"; exit 1; }
trap 'rm -rf "$T"' EXIT
echo "== E1.0 dựng từ .patch"
dung_tu_patch "$T/repo" || { echo "E1 FAIL: không dựng được từ .patch"; exit 1; }
cd "$T/repo/extensions/zalouser" || { echo "E1 FAIL: thiếu extensions/zalouser"; exit 1; }

echo "== E1.1 test album (vitest)"
chay_vitest "$T/repo" src/zalo-js.album.test.ts "$T/vitest.json" || { echo "E1 FAIL: test album đỏ"; exit 1; }

echo "== E1.2 build plugin zalouser (buildPluginNpmRuntime)"
build_tu_patch "$T/repo" || { echo "E1 FAIL: build plugin"; exit 1; }

kiem_dist dist || exit 1
echo "E1 PASS (vế group-gating là E1b, khai không chạy)"
