#!/bin/bash
# chay.sh — lượt nạp sổ lượt chạy theo lịch (BT5 so-luot-chay-s06). Chạy qua job_step để lượt hỏng thành dòng JOB FAIL [so-luot-chay]
# trong log của chính lịch này. Bộ cảnh báo VH1 đọc được dòng ấy; báo tới người thì chờ VH5 thêm job vào JOB_BAT.
# BT7: sau bước nạp, gọi một nhịp hàng việc chạy bóng của S06 (pipeline/hang-viec/bong.mjs), chỉ khi lịch gọi không kèm đối số và có tệp công tắc
# ~/.config/onehub/hang-viec-bong.on. Mã của bước nạp luôn thắng; bước nạp 0 thì bóng hỏng cho mã 20, quá trần 20 giây cho mã 21.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
export PATH="$HOME/.local/node-v24.21.0/bin:$PATH"
export DATABASE_URL="${DATABASE_URL:-postgres://oneinvest:oneinvest@localhost:5433/oneinvest}"
. "$ROOT/scripts/lib/job-step.sh"
job_step so-luot-chay nap node "$ROOT/pipeline/so-luot-chay/nap.mjs" "$@"
rc=$?
[ "$#" -eq 0 ] || exit "$rc"
if [ ! -e "$HOME/.config/onehub/hang-viec-bong.on" ]; then
  echo "hàng việc bóng: đang tắt"
  exit "$rc"
fi
# alarm đặt ở ngoài Node: bóng kẹt vòng lặp vẫn bị dừng đúng hạn (SIGALRM, mã 142).
perl -e 'alarm shift; exec @ARGV' 20 node "$ROOT/pipeline/hang-viec/bong.mjs"
bong=$?
case "$bong" in
  0) ma=0 ;;
  142) ma=21; echo "hàng việc bóng hỏng: quá 20 giây, đã dừng (mã 21)" >&2 ;;
  *) ma=20; echo "hàng việc bóng hỏng: thoát $bong (mã 20)" >&2 ;;
esac
if [ "$rc" -ne 0 ]; then exit "$rc"; fi
if [ "$ma" -ne 0 ]; then echo "hàng việc bóng hỏng, sổ lượt chạy đã nạp xong" >&2; fi
exit "$ma"
