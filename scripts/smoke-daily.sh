#!/usr/bin/env bash
# smoke-daily.sh — smoke test hằng ngày (CCP ADR-0007): discovery 1 trang,
# verify selector + số card > 0. Phát hiện Airbnb đổi markup trong 24h thay
# vì tuần sau. KHÔNG fail khi thiếu card (có thể là block/ Captcha — chỉ warn
# + webhook để người quyết); fail (exit 1) khi collector crash kỹ thuật.
#
# Env: WEBHOOK_URL (tùy chọn — POST JSON {text} khi có dấu hiệu bất thường).
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOG="$(mktemp -t smoke-daily)"

# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S01)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S01"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S01 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi

# ZC36 (claudedp-2312-4): mỗi bước chạy lệnh in một dòng ghim giờ (JOB STEP) ra stderr = log của launchd, qua
# scripts/lib/job-step.sh; sổ lượt chạy (pipeline/so-luot-chay) đọc các dòng ấy. Thứ tự bước, điều kiện dừng, mã
# thoát và chữ in ra không đổi. Tên tác vụ trong dòng ghim: smoke; nhãn bước không mang tên nguồn thật.
# Nạp SAU cổng vòng đời: cổng đóng thì lượt in đúng một dòng như trước.
# In giờ không được làm hỏng lượt thu: thiếu (hoặc không nạp được) thư viện thì cảnh báo một dòng, lượt chạy như thường.
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true
declare -F job_step >/dev/null || {
  echo "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước" >&2
  job_step() { shift 2; "$@"; }
}

# Smoke chạy ngoài cửa sổ hoạt động → tắt window + jitter để nhanh
# ZC36: bọc Ở NGOÀI phần đổi đầu ra — đầu ra của bộ thu vẫn vào tệp tạm $LOG như trước, còn dòng ghim in ở stderr
# của tệp này (= log launchd). Bọc ở trong (để redirection bao trùm job_step) thì dòng ghim rơi vào tệp tạm.
buoc_thu_br() { (cd "$ROOT/collector" && \
  CONDUCT_WINDOW=off CONDUCT_JITTER=0 AIRBNB_DISCOVERY_MAX_PAGES=1 \
  npm run collect -- collect --city hanoi --source airbnb-discovery >"$LOG" 2>&1); }
if ! job_step smoke thu-br buoc_thu_br; then
  echo "smoke: collector CRASH (exit != 0)" >&2
  tail -20 "$LOG" >&2
  [ -n "${WEBHOOK_URL:-}" ] && curl -sf -X POST -H 'content-type: application/json' \
    -d '{"text":"One Invest smoke-daily: collector crash — xem log"}' "$WEBHOOK_URL" || true
  exit 1
fi

CARDS=$(grep -oE "page 1: [0-9]+ cards" "$LOG" | grep -oE "[0-9]+" | head -1)
if [ -n "${CARDS:-}" ] && [ "$CARDS" -gt 0 ]; then
  echo "smoke: OK ($CARDS cards trang 1)"
else
  # Selector đổi hoặc bị chặn — không crash nhưng cần người nhìn
  echo "smoke: WARN — 0 card/selector không khớp (đổi markup hoặc block?)" >&2
  tail -5 "$LOG" >&2
  [ -n "${WEBHOOK_URL:-}" ] && curl -sf -X POST -H 'content-type: application/json' \
    -d '{"text":"One Invest smoke-daily WARN: 0 card — kiểm tra selector/block"}' "$WEBHOOK_URL" || true
fi
