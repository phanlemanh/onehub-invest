#!/usr/bin/env bash
# weekly-with-jitter.sh — CCP (ADR-0007): randomized delay ≤30 phút trước
# weekly-collect để cron không rơi đúng giờ tròn (tương đương systemd
# RandomizedDelaySec). launchd gọi file này, KHÔNG gọi weekly-collect trực tiếp.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S01)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S01"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S01 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi

# ZC36 (claudedp-2312-4): in giờ từng bước bằng dòng ghim (JOB STEP) của scripts/lib/job-step.sh, tác vụ «collector».
# Nạp SAU cổng vòng đời: cổng đóng thì lượt in đúng một dòng như trước.
# In giờ không được làm hỏng lượt thu: thiếu (hoặc không nạp được) thư viện thì cảnh báo một dòng, lượt chạy như thường.
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true
declare -F job_step >/dev/null || {
  echo "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước" >&2
  job_step() { shift 2; "$@"; }
}

# Lúc ngủ ngẫu nhiên KHÔNG tính vào bước (ZC36): đứng ngoài job_step.
# ZC36: bỏ `exec` — weekly-collect.sh đổi đầu ra của chính nó sang log riêng theo ngày, nên gọi trần (exec) thì
# dòng ghim rơi vào log ấy mà sổ lượt chạy không đọc. Bọc trọn weekly-collect.sh thành MỘT bước «thu-tuan»; dòng ghim
# in ở stderr của tệp này = log launchd. Tệp có set -e nên viết `|| exit $?` (mã thoát của bước thu tuần thành mã
# thoát của tệp bọc, như lúc còn exec). weekly-collect.sh và finalize-hanoi.sh không đổi.
sleep $((RANDOM % 1800))
job_step collector thu-tuan bash "$(cd "$(dirname "$0")" && pwd)/weekly-collect.sh" "$@" || exit $?
