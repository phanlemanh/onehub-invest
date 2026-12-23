#!/usr/bin/env bash
# nhin.sh — bản nhìn màn của hồ sơ ops-cloud-hien-s03 (VH3, E9): dev server chế độ máy chủ (VERCEL=1) trên cụm PostGIS dùng một
# lần, bản tin do push-ops-facts thật dựng từ nhật ký cổng giả. Không chạm :5433.
#   nhin.sh dung [cổng]   (chạy nền) dựng cụm trống, tạo tài khoản ops thử, đặt trạng thái «dut», mở dev server của worktree
#                         (mặc định 3461); dừng lệnh là xoá cụm
#   nhin.sh dut | noi | do-tre | cu | thieu   đổi trạng thái của E9. Lược đồ dựng lại mỗi lần
#                         đổi, kể cả bảng phiên: đăng nhập lại ở /login rồi mở /ops/collections
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
GIU="$ROOT/.acceptance-runs/ops-cloud-hien-s03/nhin-db-url"
dat() {
  [ -s "$GIU" ] || { echo "nhin: chưa có bản nhìn màn — chạy nhin.sh dung trước" >&2; exit 1; }
  local u; u="$(cat "$GIU")"
  # chuỗi kết nối chỉ trỏ cụm dùng một lần; không in ra
  TEST_DATABASE_URL_ADMIN="$u" DATABASE_URL="$u" node "$ROOT/scripts/ops-cloud-proto.mjs" "$@" | sed 's/ DATABASE_URL=.*//'
  # trang giữ bản tin 30 giây trong bộ nhớ đệm; chờ hết đệm để không chụp trúng bản cũ
  if [ -z "${NHIN_DAU:-}" ]; then sleep 31; echo "nhin: đã đổi, đăng nhập lại ở /login"; fi
}
case "${1:?dùng: nhin.sh dung [cổng] | dut | noi | do-tre | cu | thieu}" in
  dung)
    CONG_WEB="${2:-3461}"
    ! lsof -nP -iTCP:"$CONG_WEB" -sTCP:LISTEN >/dev/null 2>&1 || { echo "nhin: cổng $CONG_WEB đang có người dùng" >&2; exit 1; }
    mkdir -p "$(dirname "$GIU")"
    export ROOT GIU CONG_WEB
    # shellcheck disable=SC2016
    bash "$ROOT/db/db-thu.sh" oneinvest_suite_vh3nhin --chay-trong bash -c '
      set -euo pipefail
      printf "%s" "$DATABASE_URL" > "$GIU"
      node "$ROOT/scripts/dev-ops-account.mjs" >/dev/null
      NHIN_DAU=1 bash "$ROOT/_acceptance/ops-cloud-hien-s03/rang/nhin.sh" dut
      echo "nhin: mở dev server cổng $CONG_WEB"
      cd "$ROOT/app"; unset CI
      # HOME rỗng: thiếu bản tin thì trang rơi về đọc nhật ký cổng ở HOME, mà máy này có nhật ký thật
      HOME="$(mktemp -d)"; export HOME
      export VERCEL=1 DATABASE_URL="$DATABASE_URL?options=-c%20search_path%3Dops_cloud_proto"
      exec node node_modules/next/dist/bin/next dev -p "$CONG_WEB"' &
    con=$!
    trap 'kill -TERM "$con" 2>/dev/null || true; wait "$con" 2>/dev/null || true; rm -f "$GIU"' EXIT
    trap 'exit 143' TERM INT
    wait "$con" ;;
  dut) dat --mode fresh --kenh dut ;;
  noi) dat --mode fresh --kenh noi ;;
  do-tre) dat --mode fresh --kenh do-tre ;;
  cu) dat --mode stale --kenh noi ;;
  thieu) dat --mode none ;;
  *) echo "nhin: ca lạ «$1»" >&2; exit 2 ;;
esac
