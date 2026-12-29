#!/usr/bin/env bash
# HT114: chạy các ca của một tiêu chí và đếm ca ĐÃ CHẠY theo tiền tố — mẫu không khớp ca nào thì node --test vẫn thoát 0, nên phải tự đếm.
#   ca.sh goi AC-1 · chan AC-2 · hong AC-3 (route, tệp test của app) · so AC-4 · hen AC-5 · canh AC-6 · cu AC-7 · do AC-8
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2

case "${1:-}" in
  goi) n=1 so=2 ;;
  chan) n=2 so=2 ;;
  hong) n=3 so=2 ;;
  so) n=4 so=5 ;;
  hen) n=5 so=5 ;;
  canh) n=6 so=10 ;;
  cu) n=7 so=5 ;;
  do) n=8 so=8 ;;
  *) echo "ca.sh: đối số là goi, chan, hong, so, hen, canh, cu hay do"; exit 2 ;;
esac
if [ "$n" -le 3 ]; then
  THU_MUC=app; LENH=(node --import tsx --test); M=(tests/dead-man-timer.test.tsx)
else
  THU_MUC=.; LENH=(node --test); M=(scripts/dead-man-hen-gio.test.mjs)
fi
[ "$n" = 7 ] && M+=(_acceptance/bao-may-thu-chet-dung-hen/rang/so-ma-cu.test.mjs)

# dem <tiền tố> <số ca phải chạy>: thoát 0 khi mọi ca có tiền tố xanh, không bỏ qua, và đủ số.
dem() {
  local ra ma chay bo hong
  ra=$(cd "$THU_MUC" && "${LENH[@]}" --test-reporter=tap --test-name-pattern "^$1" "${M[@]}" 2>&1); ma=$?
  chay=$(grep -cE "^ok [0-9]+ - $1" <<<"$ra")
  bo=$(grep -cE "^(not )?ok [0-9]+ - $1.*# (SKIP|TODO)" <<<"$ra")
  hong=$(grep -E "^not ok [0-9]+ - $1" <<<"$ra")
  if [ -n "$hong" ] || { [ "$ma" -ne 0 ] && [ "$chay" -gt 0 ]; }; then
    echo "ĐỎ «$1»: ${hong:-node --test thoát $ma}"
    grep -E "^ +(error|message):|AssertionError" <<<"$ra" | head -5
    return 1
  fi
  if [ "$chay" -eq 0 ]; then echo "ĐỎ «$1»: không ca nào chạy"; return 1; fi
  if [ "$bo" -ne 0 ]; then echo "ĐỎ «$1»: $bo ca bỏ qua"; return 1; fi
  if [ "$chay" -lt "$2" ]; then echo "ĐỎ «$1»: $chay ca, cần ít nhất $2"; return 1; fi
  echo "xanh «$1»: $chay ca"
  grep -E "^ok [0-9]+ - $1|^# HT114" <<<"$ra"
}

# Chiều đỏ của bộ đếm: tiền tố không có ca nào phải đỏ với đúng chữ ấy.
r=$(dem "HT114-AC-99 " 1) && { echo "ĐỎ: bộ đếm cho qua một tiền tố không có ca nào"; exit 1; }
[[ "$r" == *"không ca nào chạy"* ]] || { echo "ĐỎ: bộ đếm đỏ sai lý do: $r"; exit 1; }
echo "chiều đỏ bộ đếm: $r"

dem "HT114-AC-$n " "$so" & a=$!
dem "chiều đỏ HT114-AC-$n:" 1 & b=$!
ma=0
wait $a || ma=1
wait $b || ma=1
exit $ma
