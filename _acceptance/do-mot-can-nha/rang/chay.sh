#!/usr/bin/env bash
# chay.sh — lệnh riêng của hồ sơ do-mot-can-nha (DO2). Ca:
#   pipeline  test pipeline/do-mot-can-nha.test.mjs trên cụm PostGIS dùng một lần (DB trống từ migration, số bịa)
#   app       test app/tests/mot-can-nha-quality.test.tsx trên DB thử của lượt
#   khu-hoi   khứ hồi AC-12: thẻ → hàm lưu nhãn của app → do-hang-ngay → loader (rang/khu-hoi.mts)
#   that      thước dữ liệu thật: bản chép DB máy thu → do-hang-ngay --write → soát số (rang/do-that.mjs)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
ca="${1:?dùng: chay.sh <pipeline|app|khu-hoi|that>}"
case "$ca" in
  pipeline)
    cd "$ROOT/pipeline"
    exec bash ../db/db-thu.sh oneinvest_suite_do2 --chay-trong node --test --test-concurrency=1 do-mot-can-nha.test.mjs ;;
  app)
    cd "$ROOT/app"
    exec bash ../db/db-thu.sh oneinvest_suite_do2app --chay-trong node --import tsx --test --test-concurrency=1 tests/mot-can-nha-quality.test.tsx ;;
  khu-hoi)
    cd "$ROOT/app"
    exec bash ../db/db-thu.sh oneinvest_suite_do2kh --chay-trong node --import tsx "$ROOT/_acceptance/do-mot-can-nha/rang/khu-hoi.mts" ;;
  that)
    exec bash "$ROOT/_acceptance/do-mot-can-nha/rang/do-that.sh" ;;
  *) echo "chay.sh: ca lạ «$ca»" >&2; exit 2 ;;
esac
