#!/usr/bin/env bash
# PB44 dat-tra-nhom-land — một cửa cho lệnh test của hồ sơ. api, can, ma-tran, so-tu-vung, app chạm DB: mỗi ô một DB riêng của lượt, chỉ chạy trên M5.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
H=_acceptance/dat-tra-nhom-land
T="node --import tsx --test --test-reporter=spec --test-concurrency=1"
TSX="node --import ./data-api/node_modules/tsx/dist/esm/index.mjs"
db() { local o=$1; shift; exec bash db/db-thu.sh "oneinvest_suite_pb44_$o" --chay sh -c "$*"; }
case "${1:-}" in
  api) db api "cd data-api && $T --test-name-pattern='^PB44-AC-[12] ' test/dat-nhom-land.test.ts" ;;
  ma-tran)
    $TSX --test --test-reporter=spec $H/rang/ma-tran.test.mts
    db matran "cd data-api && $T test/listing-reso.test.ts" ;;
  can)
    $TSX --test --test-reporter=spec $H/rang/bang-doi.test.mts
    db can "cd data-api && $T --test-name-pattern='^PB44-AC-4 ' test/dat-nhom-land.test.ts" ;;
  so-tu-vung) # cụm dùng một lần dựng từ mọi migration của cây, không phải bản chép DB máy thu
    node pipeline/vocab.mjs --check
    node --check $H/rang/so-tu-vung.mjs
    exec bash db/db-thu.sh oneinvest_suite_pb44_sotuvung --chay-trong sh -c \
      "node $H/rang/so-tu-vung.mjs && node pipeline/vocab.mjs --check-db && cd pipeline && node --test --test-reporter=spec scripts/vocab-db.itest.mjs" ;;
  chu | nhat-ky) # không chạm DB: DATABASE_URL trỏ cổng chết
    export DATABASE_URL=postgres://127.0.0.1:1/pb44
    cd data-api
    if [ "$1" = chu ]; then exec $T --test-name-pattern='^PB44-AC-7 ' test/dat-nhom-land.test.ts; fi
    $T --test-name-pattern='^PB44-AC-8 ' test/dat-nhom-land.test.ts
    exec $T --test-name-pattern='nhật ký|nhat-ky' test/docs-tham-chieu.test.ts ;;
  app) db app "cd app && $T tests/can-gia-cung-loai-db.test.tsx tests/gia-tot-du-an-doc.test.tsx tests/hang-gia-doc.test.tsx" ;;
  so-that) shift; exec $TSX $H/probes/so-that.mts "$@" ;;
  pham-vi)
    node $H/rang/pham-vi.mjs
    db phamvi "cd data-api && npm run typecheck && $T test/*.test.ts" ;;
  *) echo "dùng: chay.sh api|ma-tran|can|so-tu-vung|chu|nhat-ky|app|so-that|pham-vi" >&2; exit 2 ;;
esac
