#!/bin/bash
# chay-tat.sh [E…] — chạy nhiều phép đo trong một lượt khe máy, hai phép một lúc (trần của db-thu.sh --chay-trong); nhật ký về .acceptance-runs/.
# Thoát khác 0 khi có phép chưa đạt. Không có đối số thì chạy E1–E11.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
export R=_acceptance/chuan-dau-ra-moi-dem/rang RA=.acceptance-runs/chuan-dau-ra-moi-dem/thu
mkdir -p "$RA"
[ $# -gt 0 ] || set -- E11 E5 E2 E3 E1 E4 E6 E7 E8 E9 E10
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 't=$(date +%s); bash "$R/chay.sh" {} > "$RA/{}.log" 2>&1; m=$?; echo "$m" > "$RA/{}.ma"; echo "{}: mã $m, $(( $(date +%s) - t )) giây"'
hong=0
for e in "$@"; do
  [ "$(cat "$RA/$e.ma" 2>/dev/null)" = 0 ] && continue
  hong=1
  echo "===== $e"
  grep -vE '^\s*(at |duration_ms|type:|\.\.\.|---)' "$RA/$e.log" | grep -E -A24 '^(HỎNG|CHƯA ĐẠT|\s*not ok)|db-thu: .*lỗi' | head -90
  tail -4 "$RA/$e.log"
done
exit $hong
