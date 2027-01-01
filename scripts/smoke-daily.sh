#!/usr/bin/env bash
# smoke-daily.sh — lượt thử S01 hằng ngày lúc 20:00 (CCP ADR-0007). Ngày thường: discovery 1 trang,
# verify selector + số thẻ trang 1 > 0, để phát hiện nguồn đổi markup trong 24h thay vì phải đợi
# tuần sau.
# Thứ Tư, từ ngày bắt đầu ghi ở GIUA_TUAN_TU (trống = tắt; ZC42): quét đủ 15 trang thay một trang,
# như lượt tuần — nghỉ ngẫu nhiên dưới 30 phút trước, rồi gọi bộ thu với cửa sổ giờ (19–23) và nghỉ
# 2–15 giây giữa hai trang theo mặc định của nó.
# Lượt báo hỏng (exit 1) khi: bộ thu đổ vỡ kỹ thuật; trang 1 có khung thẻ mà 0 thẻ; lượt giữa tuần mà
# bộ thu không mở trang nào (ngoài cửa sổ giờ, hết trần ngày). Ngày thường mà đầu ra không có dòng
# thẻ thì chỉ cảnh báo + webhook (có thể là block/Captcha — người quyết), như trước.
#
# Env: WEBHOOK_URL (tùy chọn — POST JSON {text} khi có dấu hiệu bất thường).
set -uo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LOG="$(mktemp -t smoke-daily)"

# ZC42: ngày bắt đầu lượt giữa tuần (YYYY-MM-DD). Trống = tắt. Mạnh duyệt ngày này 29/12/2026.
GIUA_TUAN_TU="2027-01-06"

# BT12 nấc 1 (claudedp-2612-4): cổng quyền thu qua tệp — NGƯỜI ĐỌC
# collector/contract/quyen-thu.mjs (thay cổng đọc DB của đường ống).
# Từ chối (exit 3) → 0 lời gọi, thoát 0, một dòng mã + lý do; không đọc được
# quyền (exit 2) → dừng fail-closed; bản quyền trên 10 phút → một dòng «quyền cũ».
QT_RC=0
QT_KQ="$(node "$ROOT"/collector/contract/quyen-thu.mjs S01)" || QT_RC=$?
if [ "$QT_RC" -eq 3 ]; then echo "$QT_KQ — bỏ qua lượt thu S01"; exit 0; fi
if [ "$QT_RC" -ne 0 ]; then echo "❌ vong-doi S01 lỗi — dừng (fail-closed): $QT_KQ"; exit 1; fi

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

gui_webhook() {
  [ -n "${WEBHOOK_URL:-}" ] && curl -sf -X POST -H 'content-type: application/json' \
    -d "$(printf '{"text":"%s"}' "$1")" "$WEBHOOK_URL" || true
}

# ZC42: chọn lượt, SAU cổng vòng đời (nguồn tạm dừng thì không nghỉ, không gọi bộ thu, mọi ngày).
# Ngày thường = lượt thử một trang, tắt cửa sổ giờ và nghỉ giữa trang cho nhanh (như trước vòng).
# Thứ Tư (date +%u = 3) từ ngày bắt đầu trở đi = lượt giữa tuần: đủ 15 trang, cửa sổ giờ và nghỉ giữa
# trang theo mặc định của bộ thu (bỏ CONDUCT_WINDOW, CONDUCT_JITTER khỏi môi trường, kể cả khi môi trường
# ngoài đã đặt). Ngày so sánh theo chuỗi YYYY-MM-DD.
TRAN_TRANG=1
MOI_TRUONG_THU=(env CONDUCT_WINDOW=off CONDUCT_JITTER=0)
if [ -n "$GIUA_TUAN_TU" ] && [ "$(date +%u)" -eq 3 ] && [[ "$(date +%F)" > "$GIUA_TUAN_TU" || "$(date +%F)" == "$GIUA_TUAN_TU" ]]; then
  TRAN_TRANG=15
  MOI_TRUONG_THU=(env -u CONDUCT_WINDOW -u CONDUCT_JITTER)
  # Lúc ngủ ngẫu nhiên KHÔNG tính vào bước (như lượt tuần): đứng ngoài job_step.
  sleep $((RANDOM % 1800))
fi

# ZC42: MỘT bước thu «thu-br». Mọi phép xét kết quả nằm TRONG hàm bước, để dòng JOB STEP mang mã hỏng khi
# lượt báo hỏng (sổ lượt chạy chỉ đọc dòng ấy); chữ in ra và webhook đứng sau job_step. Hàng đặt LY_DO_THU
# và trả mã: rỗng = lành; crash = bộ thu thoát khác 0 (trả đúng mã ấy); 0-the = trang 1 có khung thẻ mà 0 thẻ;
# khong-mo-trang = lượt giữa tuần mà đầu ra không có dòng trang 1 (bộ thu bỏ qua); khong-dong-the = ngày
# thường mà đầu ra không có dòng trang 1 (giữ cảnh báo, thoát 0 như ca kiểm đã ký).
# ZC36: bọc Ở NGOÀI phần đổi đầu ra — đầu ra của bộ thu vẫn vào tệp tạm $LOG như trước, còn dòng ghim in ở stderr
# của tệp này (= log launchd). Bọc ở trong (để redirection bao trùm job_step) thì dòng ghim rơi vào tệp tạm.
buoc_thu_br() {
  (cd "$ROOT/collector" && "${MOI_TRUONG_THU[@]}" AIRBNB_DISCOVERY_MAX_PAGES="$TRAN_TRANG" \
    npm run collect -- collect --city hanoi --source airbnb-discovery >"$LOG" 2>&1)
  local rc=$?
  if [ "$rc" -ne 0 ]; then LY_DO_THU=crash; return "$rc"; fi
  # Số thẻ của đúng dòng «page 1: N cards»: N là số thẻ, không phải số «1» trong chữ «page 1»
  THE="$(sed -nE 's/.*page 1: ([0-9]+) cards.*/\1/p' "$LOG" | head -1)"
  if [ -z "$THE" ]; then
    if [ "$TRAN_TRANG" -gt 1 ]; then LY_DO_THU=khong-mo-trang; return 1; fi
    LY_DO_THU=khong-dong-the
    return 0
  fi
  if [ "$THE" -eq 0 ]; then LY_DO_THU=0-the; return 1; fi
  if [ "$TRAN_TRANG" -gt 1 ]; then
    # Số trang = thứ tự trang cuối cùng bộ thu đã đọc; số căn không trùng = N của dòng «done: N items»
    # (khác tổng thẻ thô: kết quả xáo trộn giữa các trang).
    TRANG="$(sed -nE 's/.*[[:space:]]page ([0-9]+): [0-9]+ cards.*/\1/p' "$LOG" | sort -n | tail -1)"
    CAN="$(sed -nE 's/.*done: ([0-9]+) items.*/\1/p' "$LOG" | tail -1)"
  fi
  return 0
}

LY_DO_THU="" THE="" TRANG="" CAN=""
if ! job_step smoke thu-br buoc_thu_br; then
  case "$LY_DO_THU" in
    crash)
      echo "smoke: collector CRASH (exit != 0)" >&2
      tail -20 "$LOG" >&2
      gui_webhook "One Invest smoke-daily: collector crash — xem log" ;;
    0-the)
      echo "smoke: FAIL — 0 thẻ ở trang 1 (có khung thẻ mà không thẻ nào: đổi markup hay bị chặn)" >&2
      tail -5 "$LOG" >&2
      gui_webhook "One Invest smoke-daily FAIL: trang 1 có 0 thẻ — kiểm tra selector/block" ;;
    *)
      echo "smoke: FAIL — lượt giữa tuần mà bộ thu không mở trang nào" >&2
      grep -F "skip:" "$LOG" >&2
      tail -5 "$LOG" >&2
      gui_webhook "One Invest smoke-daily FAIL: lượt giữa tuần không mở được trang — xem log" ;;
  esac
  exit 1
fi

if [ -z "${THE:-}" ]; then
  # Ngày thường: selector đổi hoặc bị chặn — không crash nhưng cần người nhìn
  echo "smoke: WARN — 0 card/selector không khớp (đổi markup hoặc block?)" >&2
  tail -5 "$LOG" >&2
  gui_webhook "One Invest smoke-daily WARN: 0 card — kiểm tra selector/block"
  exit 0
fi

if [ "$TRAN_TRANG" -eq 1 ]; then
  echo "smoke: OK (${THE} cards trang 1)"
  exit 0
fi

if [ "${TRANG:-0}" -ge "$TRAN_TRANG" ] && [ -n "${CAN:-}" ]; then
  echo "smoke: OK giữa tuần — ${TRANG} trang, ${CAN} căn"
else
  # Bộ thu tự dừng dưới trần (hết trang theo footer, không còn căn mới...) — bản thu vẫn giữ, cần người nhìn
  echo "smoke: OK giữa tuần — cảnh báo: quét được ${TRANG:-0} trang (dưới ${TRAN_TRANG}), ${CAN:-?} căn" >&2
fi
exit 0
