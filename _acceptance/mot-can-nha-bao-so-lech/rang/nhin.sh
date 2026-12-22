#!/usr/bin/env bash
# nhin.sh — bản nhìn màn của hồ sơ mot-can-nha-bao-so-lech (DO4, E5). Mọi thứ trên cụm PostGIS dùng một lần, không chạm :5433.
#   nhin.sh dung [cổng]   (chạy nền) dựng cụm trống, số bịa của DO2, chạy do-hang-ngay thật, tạo tài khoản ops thử, mở dev server
#                         của worktree ở cổng (mặc định 3459); dừng lệnh là xoá cụm
#   nhin.sh lech | khop   đổi năm dòng (Toà, Tách nhầm, S03, S05, S06) sang lệch / trả về trạng thái cũ; tải lại trang là thấy
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GIU="$ROOT/.acceptance-runs/mot-can-nha-bao-so-lech/nhin-db-url"
case "${1:?dùng: nhin.sh dung [cổng] | lech | khop}" in
  dung)
    CONG_WEB="${2:-3459}"
    ! lsof -nP -iTCP:"$CONG_WEB" -sTCP:LISTEN >/dev/null 2>&1 || { echo "nhin: cổng $CONG_WEB đang có người dùng" >&2; exit 1; }
    mkdir -p "$(dirname "$GIU")"
    export ROOT GIU CONG_WEB
    trap 'rm -f "$GIU"' EXIT
    # shellcheck disable=SC2016
    bash "$ROOT/db/db-thu.sh" oneinvest_suite_do4nhin --chay-trong bash -c '
      set -euo pipefail
      node "$ROOT/_acceptance/do-mot-can-nha/rang/dung-thu.mjs" --db oneinvest_suite_do4nhin_so
      export DATABASE_URL="${DATABASE_URL%/*}/oneinvest_suite_do4nhin_so"
      printf "%s" "$DATABASE_URL" > "$GIU"
      node "$ROOT/scripts/dev-ops-account.mjs" >/dev/null
      echo "nhin: mở dev server cổng $CONG_WEB"
      cd "$ROOT/app"; unset CI
      exec node node_modules/next/dist/bin/next dev -p "$CONG_WEB"' ;;
  lech | khop)
    [ -s "$GIU" ] || { echo "nhin: chưa có bản nhìn màn — chạy nhin.sh dung trước" >&2; exit 1; }
    DATABASE_URL="$(cat "$GIU")" node "$ROOT/_acceptance/mot-can-nha-bao-so-lech/rang/dat-lech.mjs" "$1" ;;
  *) echo "nhin: ca lạ «$1»" >&2; exit 2 ;;
esac
