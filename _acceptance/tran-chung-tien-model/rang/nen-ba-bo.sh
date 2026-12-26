#!/usr/bin/env bash
# HT87 — số nền của ba bộ agent, app, app_ui: gọi thẳng lệnh test, KHÔNG qua suite-neu-doi (đường nền thường tự bỏ qua ba bộ
# này khi nhánh chưa đổi vùng). Chạy trọn cả ba dù bộ trước đỏ; chỉ chạy trên M5 qua khe phụ. Thoát 1 khi có bộ đỏ.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)" || exit 2
xau=0
mot() {
  local ten=$1 lenh=$2 t0=$SECONDS ma
  echo "=== BO $ten bắt đầu $(date '+%F %T') · $(git rev-parse HEAD)"
  bash -c "$lenh" 2>&1; ma=$?
  echo "=== BO $ten mã $ma · $((SECONDS - t0)) s"
  [ "$ma" = 0 ] || xau=1
}
mot agent 'cd agent && npm test'
mot app 'cd app && npx tsc --noEmit && npm run lint'
mot app_ui 'cd app && npm test'
exit $xau
