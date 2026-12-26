#!/usr/bin/env bash
# GT17: chạy nhiều phép đo trong một khe M5. Mỗi tham số là một chặng, các phép đo nối bằng dấu + chạy song song: chay.sh ba-loi gia-m2+khong-lui
# Chỉ chạy ở máy phát triển: khe M5 hỏng thì lớp bọc của kit chuyển lệnh về máy thu, lúc ấy dừng ngay thay vì chép DB trên máy thu.
grep -qs '^\(export \)\{0,1\}VAI=may-phat-trien' "$HOME/.config/onehub/hai-may.env" || { echo "ĐỎ: không phải máy phát triển — không chạy"; exit 2; }
G="$(mktemp -d)"; RC=0; trap 'kill $(jobs -p) 2>/dev/null; wait; rm -rf "$G"' EXIT; trap 'exit 130' INT TERM
for chang in "$@"; do
  PID=()
  for p in ${chang//+/ }; do t0=$SECONDS; ( bash "_acceptance/bat-doi-gia-cung-can/probes/$p.sh" > "$G/$p.log" 2>&1; ma=$?; echo "thoát $ma sau $((SECONDS - t0))s" >> "$G/$p.log"; exit $ma ) & PID+=($!); done
  for i in ${PID[@]+"${PID[@]}"}; do wait "$i" || RC=1; done
  for p in ${chang//+/ }; do echo "######## $p"; cat "$G/$p.log"; done
done
[ $RC = 0 ] && echo "XANH: chay $*" || echo "ĐỎ: chay $*"; exit $RC
