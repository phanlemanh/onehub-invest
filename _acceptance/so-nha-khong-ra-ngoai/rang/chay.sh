#!/usr/bin/env bash
# PB43 so-nha-khong-ra-ngoai — một cửa cho lệnh test của hồ sơ. thuan, hai-ban, hop-dong không chạm DB; api, app chạy trên DB riêng của lượt.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
T="node --import tsx --test --test-reporter=spec --test-concurrency=1"
case "${1:-}" in
  thuan)    cd data-api && exec $T test/ten-duong.test.ts ;;
  hop-dong) cd data-api && exec $T test/ten-duong-hop-dong.test.ts ;;
  hai-ban)  cd app && exec $T tests/ten-duong-hai-ban.test.tsx ;;
  api)      exec bash db/db-thu.sh oneinvest_suite_pb43_api --chay sh -c "cd data-api && $T test/ten-duong-route.test.ts" ;;
  app)      exec bash db/db-thu.sh oneinvest_suite_pb43_app --chay sh -c "cd app && $T tests/ten-duong-trang-tin.test.tsx" ;;
  *) echo "dùng: chay.sh thuan|hop-dong|hai-ban|api|app" >&2; exit 2 ;;
esac
