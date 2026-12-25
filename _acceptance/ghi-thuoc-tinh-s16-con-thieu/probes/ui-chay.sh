#!/usr/bin/env bash
# ui-chay.sh [kiem] — E9: dev server của worktree ở cổng 3463 trên cụm PostGIS dùng một lần, dữ liệu giả do dung-db-gia.mjs dựng. Chạy ở nền; dừng tiến
# trình này thì máy chủ dừng và cụm bị xoá. Không chạm DB :5433, không khoá cloud. «kiem»: dựng xong thì gọi trang đăng nhập một lần rồi thoát.
# Sẵn sàng khi in «ui-chay: sẵn sàng http://localhost:3463»; tài khoản ở .claude/ops-test-account.json.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[ ! -L app/node_modules ] || { echo "ui-chay: app/node_modules là liên kết, Turbopack không chạy; chép thật bằng cp -Rc" >&2; exit 2; }
! lsof -nP -iTCP:3463 -sTCP:LISTEN >/dev/null 2>&1 || { echo "ui-chay: cổng 3463 đang có tiến trình khác" >&2; exit 2; }
source _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/khong-cloud.sh
trap 'rm -rf "$NHA_TRONG"' EXIT
export CHE_DO="${1:-}"
bash db/db-thu.sh oneinvest_suite_da81_ui --chay-trong "${KHONG_CLOUD[@]}" bash -c '
  set -uo pipefail
  unset CI
  export DBV_PG_SERVER="${DATABASE_URL%/*}"
  RA=$(node _acceptance/ghi-thuoc-tinh-s16-con-thieu/probes/dung-db-gia.mjs) || { echo "$RA"; exit 1; }
  echo "$RA" | grep -v "^DATABASE_URL="
  export DATABASE_URL="$(echo "$RA" | sed -n "s/^DATABASE_URL=//p")"
  node scripts/dev-ops-account.mjs >/dev/null || exit 1
  cd app || exit 1
  node node_modules/next/dist/bin/next dev -p 3463 & P=$!
  trap "kill $P 2>/dev/null" EXIT TERM INT
  for _ in $(seq 1 90); do curl -sf -o /dev/null http://localhost:3463/login && break; kill -0 $P 2>/dev/null || exit 1; sleep 2; done
  curl -sf -o /dev/null http://localhost:3463/login || { echo "ui-chay: máy chủ không trả lời"; exit 1; }
  echo "ui-chay: sẵn sàng http://localhost:3463"
  [ "$CHE_DO" = kiem ] || wait $P'
