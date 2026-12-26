#!/bin/bash
# chay-tat.sh [E…] — chạy nhiều phép đo của hồ sơ trong một lượt khe máy, hai phép một lúc; nhật ký từng phép về .acceptance-runs/.
# Thoát khác 0 khi có phép chưa đạt. Không có đối số thì chạy đủ E1–E11.
set -uo pipefail
R="$(cd "$(dirname "$0")" && pwd)"
cd "$R/../../.." || exit 2
export R RA=".acceptance-runs/quyen-thu-qua-hop-dong-doc/thu"
mkdir -p "$RA"
[ $# -gt 0 ] || set -- E1 E2 E3 E4 E5 E6 E7 E8 E9 E10 E11
printf '%s\n' "$@" | xargs -P 2 -I{} bash -c 't=$(date +%s); bash "$R/chay.sh" {} > "$RA/{}.log" 2>&1; m=$?; echo "$m" > "$RA/{}.ma"; echo "{}: mã $m, $(( $(date +%s) - t )) giây"'
hong=0
for e in "$@"; do
  [ "$(cat "$RA/$e.ma" 2>/dev/null)" = 0 ] && continue
  hong=1
  echo "===== $e"
  grep -E '^(SAI|CHƯA ĐẠT|✖|not ok|thước hỏng)|^    ' "$RA/$e.log" | head -60
  tail -5 "$RA/$e.log"
done
exit $hong
