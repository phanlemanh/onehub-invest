#!/usr/bin/env bash
# weekly-with-jitter.sh — CCP (ADR-0007): randomized delay ≤30 phút trước
# weekly-collect để cron không rơi đúng giờ tròn (tương đương systemd
# RandomizedDelaySec). launchd gọi file này, KHÔNG gọi weekly-collect trực tiếp.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# ZC36 (claudedp-2312-4): in giờ từng bước bằng dòng ghim (JOB STEP) của scripts/lib/job-step.sh, tác vụ «collector».
# Thiếu thư viện → dừng rõ, không thu «mò» mà không có sổ.
. "$ROOT/scripts/lib/job-step.sh" || { echo "❌ thiếu scripts/lib/job-step.sh — dừng (fail-closed)" >&2; exit 1; }
# 2610-13 (TV2b): cổng vòng đời S01 — DUY NHẤT qua pipeline/lib/vong-doi.mjs.
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; lỗi (exit 2) → dừng.
VD_RC=0
VD_KQ="$(node "$ROOT"/pipeline/lib/vong-doi.mjs S01)" || VD_RC=$?
if [ "$VD_RC" -eq 3 ]; then echo "$VD_KQ — bỏ qua lượt thu S01"; exit 0; fi
if [ "$VD_RC" -ne 0 ]; then echo "❌ vong-doi S01 lỗi — dừng (fail-closed)"; exit 1; fi

# Lúc ngủ ngẫu nhiên KHÔNG tính vào bước (ZC36): đứng ngoài job_step.
# ZC36: bỏ `exec` — weekly-collect.sh đổi đầu ra của chính nó sang log riêng theo ngày, nên gọi trần (exec) thì
# dòng ghim rơi vào log ấy mà sổ lượt chạy không đọc. Bọc trọn weekly-collect.sh thành MỘT bước «thu-tuan»; dòng ghim
# in ở stderr của tệp này = log launchd. Tệp có set -e nên viết `|| exit $?` (mã thoát của bước thu tuần thành mã
# thoát của tệp bọc, như lúc còn exec). weekly-collect.sh và finalize-hanoi.sh không đổi.
sleep $((RANDOM % 1800))
job_step collector thu-tuan bash "$(cd "$(dirname "$0")" && pwd)/weekly-collect.sh" "$@" || exit $?
