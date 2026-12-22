#!/bin/bash
# chay.sh — lượt nạp sổ lượt chạy theo lịch (BT5 so-luot-chay-s06). Chạy qua job_step để lượt hỏng thành dòng JOB FAIL [so-luot-chay]
# trong log của chính lịch này. Bộ cảnh báo VH1 đọc được dòng ấy; báo tới người thì chờ VH5 thêm job vào JOB_BAT.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
. "$ROOT/scripts/lib/job-step.sh"
job_step so-luot-chay nap node "$ROOT/pipeline/so-luot-chay/nap.mjs" "$@"
exit $?
