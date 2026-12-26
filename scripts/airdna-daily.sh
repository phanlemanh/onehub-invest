#!/bin/bash
# airdna-daily.sh — quét AirDNA toàn quốc mỗi đêm (E2 mở rộng).
# 1) airdna-rotate chọn N market chưa thu gần đây (xoay vòng, cap CCP/ADR-0009)
# 2) collect --city vn (activity window 19-23h + jitter + cap do scheduler giữ)
# 3) transform-airdna + dq-truthful-coverage
# Log: pipeline/logs/airdna-daily.log (StandardOutPath của launchd)
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S02)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S02"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S02 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi

# ZC36 (claudedp-2312-4): mỗi bước chạy lệnh in một dòng ghim giờ (JOB STEP) ra stderr = log của launchd, qua
# scripts/lib/job-step.sh; sổ lượt chạy (pipeline/so-luot-chay) đọc các dòng ấy. Tệp có set -e nên gọi kiểu
# `job_step … || exit $?`: gọi trần thì lệnh hỏng làm cả lượt chết TRƯỚC khi in dòng ghim. Thứ tự bước, điều kiện
# dừng, mã thoát và chữ in ra không đổi. Tên tác vụ trong dòng ghim: s02-ngay (không tên nguồn thật).
# Nạp SAU cổng vòng đời: cổng đóng thì lượt in đúng một dòng như trước.
# In giờ không được làm hỏng lượt thu: thiếu (hoặc không nạp được) thư viện thì cảnh báo một dòng, lượt chạy như thường.
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true
declare -F job_step >/dev/null || {
  echo "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước" >&2
  job_step() { shift 2; "$@"; }
}

cd "$ROOT/collector"

# dist có thể mất sau git clean — build nếu thiếu
[ -f dist/cli.js ] || job_step s02-ngay dung npm run build || exit $?

rc=0
SLICE="$(job_step s02-ngay chon-vung node "$ROOT/pipeline/airdna-rotate.mjs")" || rc=$?
if [ "$rc" -ne 0 ]; then
  # BT12 nấc 1: qua cổng quyền rồi mà đọc hỏng DB (chọn vùng) → nói rõ việc bỏ là
  # vì không đọc được «danh sách việc»; mã thoát của bước giữ nguyên như trước khi sửa.
  echo "S02 bỏ lượt: không đọc được danh sách việc cần thu trong DB (airdna-rotate lỗi)"
  exit "$rc"
fi
if [ -z "$SLICE" ]; then
  echo "$(date -Iseconds) rotation: không còn market nào cần thu"
  exit 0
fi
echo "$(date -Iseconds) rotation slice: $SLICE"

job_step s02-ngay thu env AIRDNA_MARKETS="$SLICE" node dist/cli.js collect --city vn --source airdna-research \
  || exit $?

SNAP="$(ls -td snapshots/vn/vn__airdna-research__* 2>/dev/null | head -1)"
if [ -n "$SNAP" ]; then
  echo "$(date -Iseconds) transform $SNAP"
  job_step s02-ngay transform node "$ROOT/pipeline/transform-airdna.mjs" "$ROOT/collector/$SNAP" || exit $?
  job_step s02-ngay do-phu node "$ROOT/pipeline/dq-truthful-coverage.mjs" || exit $?
else
  echo "$(date -Iseconds) không thấy snapshot mới (ngoài activity window?)" >&2
fi
echo "$(date -Iseconds) done"
