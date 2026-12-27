#!/usr/bin/env bash
# GT19: chạy nhiều phép đo trong một khe M5. Mỗi tham số là một chặng, các phép nối bằng dấu + chạy song song (nhiều nhất hai):
#   chay.sh dem-that+khong-dung ghi-hai-lan+lui thieu-cot
cd "$(dirname "$0")/../../.." || exit 2
grep -qs '^\(export \)\{0,1\}VAI=may-phat-trien' "$HOME/.config/onehub/hai-may.env" || { echo "ĐỎ: không phải máy phát triển — không chạy"; exit 2; }
G="$(mktemp -d)"; RC=0; trap 'kill $(jobs -p) 2>/dev/null; wait; rm -rf "$G"' EXIT; trap 'exit 130' INT TERM
[ $# -gt 0 ] || { echo "ĐỎ: thiếu tên phép đo"; exit 2; }
for chang in "$@"; do
  read -ra ds <<< "${chang//+/ }"; PID=()
  [ ${#ds[@]} -le 2 ] || { echo "ĐỎ: một chặng nhiều nhất hai phép đo: $chang"; exit 2; }
  for p in "${ds[@]}"; do t0=$SECONDS; ( bash "_acceptance/gia-tot-khong-lap-can/probes/$p.sh" > "$G/$p.log" 2>&1; ma=$?; echo "thoát $ma sau $((SECONDS - t0)) giây" >> "$G/$p.log"; exit $ma ) & PID+=($!); done
  for i in "${PID[@]}"; do wait "$i" || RC=1; done
  for p in "${ds[@]}"; do echo "######## $p"; cat "$G/$p.log"; done
done
[ $RC = 0 ] && echo "XANH: chay $*" || echo "ĐỎ: chay $*"; exit $RC
