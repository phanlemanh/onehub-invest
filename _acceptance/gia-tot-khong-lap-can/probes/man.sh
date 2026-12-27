#!/usr/bin/env bash
# man.sh [chup <thư mục ảnh>] — E7, E9: chạy app của cây này ở cổng 3471 trên cụm PostGIS dùng một lần, dữ liệu bịa do man-nap.mjs dựng.
# Không chạm DB :5433. Không đối số: giữ chạy tới khi bị dừng, in «man: sẵn sàng http://localhost:3471» (tài khoản .claude/ops-test-account.json).
# chup: chụp danh sách, sheet nhóm máy gom, sheet căn S06 ở 1440 và 375, sáng và tối, rồi tắt.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[ ! -L app/node_modules ] || { echo "man: app/node_modules là liên kết, Turbopack không chạy; chép thật bằng cp -Rc" >&2; exit 2; }
! lsof -nP -iTCP:3471 -sTCP:LISTEN >/dev/null 2>&1 || { echo "man: cổng 3471 đang có tiến trình khác" >&2; exit 2; }
[ -z "${1:-}" ] || { [ "$1" = chup ] && [ -n "${2:-}" ]; } || { echo "man: dùng man.sh [chup <thư mục ảnh>]" >&2; exit 2; }
export GT19_ANH="${2:-}"
[ -z "$GT19_ANH" ] || { mkdir -p "$GT19_ANH" && GT19_ANH="$(cd "$GT19_ANH" && pwd)"; }
bash db/db-thu.sh oneinvest_suite_gt19_man --chay-trong bash -c '
  set -uo pipefail
  unset CI
  export DBV_PG_SERVER="${DATABASE_URL%/*}"
  RA=$(node _acceptance/gia-tot-khong-lap-can/probes/man-nap.mjs) || { echo "$RA"; exit 1; }
  export DATABASE_URL="$(echo "$RA" | sed -n "s/^DATABASE_URL=//p")"
  [ -n "$DATABASE_URL" ] || { echo "man: không dựng được DB"; exit 1; }
  node scripts/dev-ops-account.mjs >/dev/null || exit 1
  (cd app && exec node node_modules/next/dist/bin/next dev -p 3471) > .gt19-man.log 2>&1 & P=$!
  trap "kill $P 2>/dev/null; rm -f .gt19-man.log" EXIT TERM INT
  for _ in $(seq 1 60); do curl -sf -o /dev/null http://localhost:3471/login && break; kill -0 $P 2>/dev/null || break; sleep 1; done
  curl -sf -o /dev/null http://localhost:3471/login || { echo "man: máy chủ không trả lời"; tail -20 .gt19-man.log; exit 1; }
  if [ -z "$GT19_ANH" ]; then echo "man: sẵn sàng http://localhost:3471"; wait $P; exit 0; fi
  loi=0
  for m in "danh-sach /ops/deals" "nhom-ba-tin /ops/deals?can=g2" "can-s06 /ops/deals?can=s06b"; do
    (set -- $m; r=0; for co in 1440x900 375x812; do for nen in light dark; do
      UI_CAPTURE_SCHEME=$nen UI_CAPTURE_SIZE=$co bash scripts/ui-capture.sh "http://localhost:3471$2" "$GT19_ANH/$1-${co%x*}-$nen.png" || r=1
    done; done; exit $r) & ds="${ds:-} $!"
  done
  for x in $ds; do wait $x || loi=1; done
  exit $loi'
