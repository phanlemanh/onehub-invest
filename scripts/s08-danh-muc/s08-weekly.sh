#!/bin/bash
# s08-weekly.sh — lượt thu S08 (danh mục quỹ căn) MỘT LẦN MỖI TUẦN theo preset
# launchd (claudedp-3110-10). Chính sách Mạnh duyệt 24/10: chỉ đọc, ≤1 lượt/tuần,
# chỉ dùng nội bộ — lịch này CHÍNH LÀ cơ chế giữ nhịp 1 lần/tuần.
#
# Tầng A (tên thật/endpoint) nằm ở ~/.oneinvest/s08.env (không commit):
#   S08_API_BASE, S08_EP_UNITS, S08_EP_CATALOG, S08_EP_DETAIL
# Thiếu file → dừng rõ (fail-closed), không thu mò.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"

ENV_TANG_A="$HOME/.oneinvest/s08.env"
if [ ! -f "$ENV_TANG_A" ]; then
  echo "❌ thiếu $ENV_TANG_A (tầng A — cấu hình local, xem collector/src/collectors/s08-danh-muc.ts)" >&2
  exit 1
fi
set -a; . "$ENV_TANG_A"; set +a
export S08_PROJECTS="${S08_PROJECTS:-all}"

# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S08)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S08"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ quyen-thu S08 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi


# ZC36 (claudedp-2312-4): mỗi bước chạy lệnh in một dòng ghim giờ (JOB STEP) ra stderr = log của launchd, qua
# scripts/lib/job-step.sh; sổ lượt chạy (pipeline/so-luot-chay) đọc các dòng ấy. Thứ tự bước, điều kiện dừng, mã thoát
# và chữ in ra không đổi. Tên tác vụ trong dòng ghim: s08-danh-muc; nhãn bước không mang tên nguồn thật.
# Nạp SAU cổng vòng đời: cổng đóng thì lượt in đúng một dòng như trước.
# In giờ không được làm hỏng lượt thu: thiếu (hoặc không nạp được) thư viện thì cảnh báo một dòng, lượt chạy như thường.
bash -n "$ROOT/scripts/lib/job-step.sh" 2>/dev/null && . "$ROOT/scripts/lib/job-step.sh" || true
declare -F job_step >/dev/null || {
  echo "⚠️ không nạp được scripts/lib/job-step.sh — lượt vẫn chạy, không in giờ từng bước" >&2
  job_step() { shift 2; "$@"; }
}

# Thu (đã qua cổng). Chạy theo lịch nên mở cửa sổ conduct; jitter tắt cho REST
# API đăng nhập hợp lệ ~850 request/lượt (trùng conduct lượt tay 24/10 & 1/11).
job_step s08-danh-muc thu env CONDUCT_WINDOW=off CONDUCT_JITTER=0 \
  node "$ROOT"/collector/dist/cli.js collect --city vn --source s08-danh-muc || {
  echo "❌ bước thu S08 lỗi"; exit 1; }

# Nạp snapshot s08 MỚI NHẤT (idempotent — chạy lại không nhân dòng; importer
# bỏ item catalog/detail theo s08RowOf).
SNAP="$(ls -t "$ROOT"/collector/snapshots/vn 2>/dev/null | grep '^vn__s08-danh-muc__' | head -1)"
if [ -z "$SNAP" ]; then echo "❌ không thấy snapshot s08-danh-muc sau thu"; exit 1; fi
job_step s08-danh-muc nap node "$ROOT"/pipeline/import-airbnb.mjs "$ROOT"/collector/snapshots/vn/"$SNAP" || {
  echo "❌ bước nạp S08 lỗi"; exit 1; }
echo "✅ S08 tuần: thu + nạp xong ($SNAP)"
