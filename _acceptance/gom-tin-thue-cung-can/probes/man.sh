#!/usr/bin/env bash
# man.sh chup <thư mục ảnh> | giu — E7: chạy app của cây này ở cổng 3472 trên cụm PostGIS dùng một lần, dữ liệu bịa do man-nap.mjs dựng.
# Không chạm DB :5433. giu: giữ chạy tới khi bị dừng, in «man: sẵn sàng http://localhost:3472» (tài khoản .claude/ops-test-account.json).
# Thiếu đối số thì thoát 2, không dựng gì. Cả hai việc chỉ trên máy phát triển (may.sh).
# chup: đi lượt chuột và lượt bàn phím (man-luong.mjs), chụp ở 1440 và 375, sáng và tối, ghi ban-chay.json, rồi tắt. Chỉ trên máy phát triển.
# app/node_modules là liên kết (cây của khe M5) thì Turbopack không chạy: chạy app từ bản chép tạm của đúng cây này.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
! lsof -nP -iTCP:3472 -sTCP:LISTEN >/dev/null 2>&1 || { echo "man: cổng 3472 đang có tiến trình khác" >&2; exit 2; }
{ [ "${1:-}" = giu ] && [ $# = 1 ]; } || { [ "${1:-}" = chup ] && [ -n "${2:-}" ]; } || { echo "man: dùng man.sh chup <thư mục ảnh> | giu" >&2; exit 2; }
. _acceptance/gia-tot-khong-lap-can/probes/may.sh; may_duoc_chay || exit 2
export GT21_ANH="${2:-}" GT21_CAY="$PWD"
if [ -L app/node_modules ]; then
  GT21_CAY="$(mktemp -d)"; trap 'rm -rf "$GT21_CAY"' EXIT
  git ls-files -z -co --exclude-standard app pipeline scripts agent db | tar --null -T - -cf - | tar -x -C "$GT21_CAY" || exit 2
  N="$(cd app/node_modules && pwd -P)"
  cp -cR "$N" "$GT21_CAY/app/node_modules" 2>/dev/null || { rm -rf "$GT21_CAY/app/node_modules"; cp -R "$N" "$GT21_CAY/app/node_modules" || exit 2; }
fi
[ -z "$GT21_ANH" ] || { mkdir -p "$GT21_ANH" && GT21_ANH="$(cd "$GT21_ANH" && pwd)"; }
bash db/db-thu.sh oneinvest_suite_gt21_chup --chay-trong bash -c '
  set -uo pipefail
  unset CI
  export DBV_PG_SERVER="${DATABASE_URL%/*}"
  RA=$(node _acceptance/gom-tin-thue-cung-can/probes/man-nap.mjs) || { echo "$RA"; exit 1; }
  export DATABASE_URL="$(echo "$RA" | sed -n "s/^DATABASE_URL=//p")"
  [ -n "$DATABASE_URL" ] || { echo "man: không dựng được DB"; exit 1; }
  node scripts/dev-ops-account.mjs >/dev/null || exit 1
  (cd "$GT21_CAY/app" && exec node node_modules/next/dist/bin/next dev -p 3472) > .gt21-man.log 2>&1 & P=$!
  trap "kill $P 2>/dev/null; rm -f .gt21-man.log" EXIT TERM INT
  for _ in $(seq 1 60); do curl -sf -o /dev/null http://localhost:3472/login && break; kill -0 $P 2>/dev/null || break; sleep 1; done
  curl -sf -o /dev/null http://localhost:3472/login || { echo "man: máy chủ không trả lời"; tail -20 .gt21-man.log; exit 1; }
  if [ -z "$GT21_ANH" ]; then echo "man: sẵn sàng http://localhost:3472"; wait $P; exit 0; fi
  node _acceptance/gom-tin-thue-cung-can/probes/man-luong.mjs http://localhost:3472 "$GT21_ANH"'
