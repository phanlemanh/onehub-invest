#!/usr/bin/env bash
# chup-e10.sh <that|gia> <slug của khoá> — E10 của NG5 trong MỘT lệnh, để chạy ở khe chấm M5: DB của riêng lượt, next dev VERCEL=1, tài khoản thử tạo trong chính DB ấy, bốn ảnh.
#   that  bản chép trọn DB máy thu (db/db-thu.sh --chay, DB xoá khi xong), kèm ba con số của lời 3
#   gia   cụm PostGIS dùng một lần, dữ liệu giả, không chạm DB nào có thật; chạy thử cả E7 --kho trên dữ liệu giả
# Ảnh và nhật ký ở .acceptance-runs/<slug của khoá>/e10-<that|gia>/ — khe loại s4 chỉ kéo thư mục ấy về Mac mini.
# Không tạo hay xoay tài khoản trên DB máy thu: DATABASE_URL luôn là DB của lượt. Còn khoá cloud trong môi trường thì dừng trước khi làm gì.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
P=_acceptance/danh-ba-nguoi-len-cloud/probes
case "${1:-}" in that|gia) ;; *) echo "dùng: chup-e10.sh <that|gia> <slug của khoá>" >&2; exit 2 ;; esac
[[ "${2:-}" =~ ^[a-z0-9][a-z0-9-]+$ ]] || { echo "chup-e10: thiếu slug của khoá" >&2; exit 2; }
if [ "${3:-}" != trong ]; then
  command -v playwright-cli >/dev/null || { echo "chup-e10: máy này thiếu playwright-cli" >&2; exit 3; }
  node $P/khong-khoa-cloud.mjs || exit 3
  unset DATABASE_URL
  NM="$(readlink app/node_modules || echo thu-muc-that)"; CAY="$(git status --porcelain | shasum)"
  if [ "$1" = that ]; then CHAY=--chay; else CHAY=--chay-trong; fi
  rm -rf ".acceptance-runs/$2/e10-$1"; mkdir -p ".acceptance-runs/$2/e10-$1"  # thư mục của chính lệnh này, bản lượt trước
  bash db/db-thu.sh oneinvest_suite_ng5e $CHAY bash $P/chup-e10.sh "$1" "$2" trong; r=$?
  # Soát sau lượt, khi mọi phần dọn đã chạy: node_modules, cây, cổng, tài khoản thử. Lệch thì đỏ.
  { NS="$(readlink app/node_modules || echo thu-muc-that)"; d=0
    [ "$NS" = "$NM" ] && [ -e app/node_modules/next/package.json ] && echo "dọn: node_modules như trước lượt ($([ -L app/node_modules ] && echo "liên kết, bản chép riêng đã xoá" || echo "thư mục thật"))" || { echo "ĐỎ  dọn: node_modules khác trước lượt"; d=1; }
    [ "$(git status --porcelain | shasum)" = "$CAY" ] && echo "dọn: cây như trước lượt" || { echo "ĐỎ  dọn: cây khác trước lượt"; git status --porcelain | head -5; d=1; }
    lsof -nP -iTCP:3467 -sTCP:LISTEN >/dev/null 2>&1 && { echo "ĐỎ  dọn: cổng 3467 còn người nghe"; d=1; } || echo "dọn: cổng 3467 trống"
    echo "chup-e10: mã lượt $r, dọn $([ $d = 0 ] && echo sạch || echo ĐỎ) · $(date -u +%FT%TZ)"; echo $d >".acceptance-runs/$2/e10-$1/don.ma"
  } 2>&1 | tee -a ".acceptance-runs/$2/e10-$1/nhat-ky.txt"
  [ "$(cat ".acceptance-runs/$2/e10-$1/don.ma" 2>/dev/null)" = 0 ] || exit 1
  exit $r
fi
[[ "${DATABASE_URL:-}" =~ /oneinvest_suite_ng5e[a-z0-9_]*$ ]] || { echo "chup-e10: DATABASE_URL không phải DB của lượt, dừng" >&2; exit 2; }
RA=".acceptance-runs/$2/e10-$1"; mkdir -p "$RA"; r=0
exec > >(tee "$RA/nhat-ky.txt") 2>&1
echo "sha $(git rev-parse HEAD) · DB ${DATABASE_URL##*/} · $(date -u +%FT%TZ)"
if [ "$1" = gia ]; then
  node $P/gieo-gia.mjs || exit 1
  node pipeline/scripts/do-danh-ba-nguoi-cloud.mjs --kho || { echo "ĐỎ  E7 --kho trên dữ liệu giả"; r=1; }
fi
DEM=$(node $P/dem-nguoi.mjs) || r=1
printf '%s\n' "$DEM"
if [ "$1" = gia ]; then
  # Đối chứng: ca số dùng chung đã cấy phải ra đúng dòng này.
  MONG='2 tài khoản, 2 tin sống mang số ấy, 1 tin của người đích; người theo số còn 0 tin riêng; gộp bởi luật một–một; thẻ duyệt: pending'
  case "$DEM" in *"đang gộp: 1"*"$MONG"*) echo "đạt  đếm đúng ca số dùng chung đã cấy" ;; *) echo "ĐỎ  không đếm đúng ca số dùng chung đã cấy"; r=1 ;; esac
fi
CONG=3467
lsof -nP -iTCP:$CONG -sTCP:LISTEN >/dev/null 2>&1 && { echo "chup-e10: cổng $CONG đang bận" >&2; exit 2; }
# Dọn: chỉ tiến trình và tệp của lượt này. Tệp tài khoản thử có sẵn thì cất đi rồi trả lại, không dùng và không xoá.
LK=""; DEV=""; CAT="$(mktemp -d)"; TK="ops-role-test-account.json viewer-test-account.json"
cp app/next-env.d.ts "$CAT/next-env.d.ts"; CO_AG=0; [ -e app/AGENTS.md ] && CO_AG=1
don() { [ -n "$DEV" ] && { kill "$DEV" 2>/dev/null; wait "$DEV" 2>/dev/null; }
  cp "$CAT/next-env.d.ts" app/next-env.d.ts; [ $CO_AG = 1 ] || rm -f app/AGENTS.md
  if [ -n "$LK" ] && [ ! -L app/node_modules ]; then rm -rf app/node_modules; ln -s "$LK" app/node_modules; fi
  for f in $TK; do rm -f ".claude/$f"; [ -e "$CAT/$f" ] && mv "$CAT/$f" ".claude/$f"; done; rm -rf "$CAT"; }
trap don EXIT; trap 'exit 143' TERM; trap 'exit 130' INT
for f in $TK; do [ -e ".claude/$f" ] && mv ".claude/$f" "$CAT/$f"; done
# Turbopack không nhận node_modules là liên kết (worktree chấm nối về checkout chính): chép bản sao theo khối, xong thì trả lại liên kết.
if [ -L app/node_modules ]; then LK="$(readlink app/node_modules)"; rm app/node_modules; cp -Rc "$LK" app/node_modules || { echo "chup-e10: không chép được node_modules" >&2; exit 1; }; fi
( cd app && unset CI && VERCEL=1 NEXT_TELEMETRY_DISABLED=1 exec node node_modules/next/dist/bin/next dev -p $CONG ) >"$RA/dev.log" 2>&1 & DEV=$!
for _ in $(seq 1 90); do curl -sf -o /dev/null "http://localhost:$CONG/login" && break; kill -0 $DEV 2>/dev/null || break; sleep 2; done
curl -sf -o /dev/null "http://localhost:$CONG/login" || { echo "ĐỎ  bản chạy không lên"; tail -5 "$RA/dev.log"; exit 1; }
E10_BASE="http://localhost:$CONG" node $P/chup-e10.mjs "$RA" "E10-$1" || r=1
exit $r
