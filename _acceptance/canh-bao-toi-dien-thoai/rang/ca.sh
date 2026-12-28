#!/usr/bin/env bash
# HT111: chạy các ca của một tiêu chí và đếm ca ĐÃ CHẠY theo tiền tố — mẫu không khớp ca nào thì node --test vẫn thoát 0, nên phải tự đếm.
#   ca.sh mo AC-1 · nhac AC-2 · yen AC-3 · hong AC-4 · thu AC-5 (phần máy) · thuoc AC-6
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
M=scripts/canh-bao-dien-thoai.test.mjs

# dem <tiền tố> <số ca phải chạy>: thoát 0 khi mọi ca có tiền tố xanh, không bỏ qua, và đủ số.
dem() {
  local ra ma chay bo hong
  ra=$(node --test --test-reporter=tap --test-name-pattern "^$1" "$M" 2>&1); ma=$?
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
  grep -E "^ok [0-9]+ - $1" <<<"$ra"
}

case "${1:-}" in
  mo) n=1 so=3 ;;
  nhac) n=2 so=10 ;;
  yen) n=3 so=2 ;;
  hong) n=4 so=5 ;;
  thu) n=5 so=4 ;;
  thuoc) n=6 so=10 ;;
  *) echo "ca.sh: đối số là mo, nhac, yen, hong, thu hay thuoc"; exit 2 ;;
esac

# Chiều đỏ của bộ đếm: tiền tố không có ca nào phải đỏ với đúng chữ ấy.
r=$(dem "HT111-AC-99 " 1) && { echo "ĐỎ: bộ đếm cho qua một tiền tố không có ca nào"; exit 1; }
[[ "$r" == *"không ca nào chạy"* ]] || { echo "ĐỎ: bộ đếm đỏ sai lý do: $r"; exit 1; }
echo "chiều đỏ bộ đếm: $r"

dem "HT111-AC-$n " "$so" & a=$!
dem "chiều đỏ HT111-AC-$n:" 1 & b=$!
ma=0
wait $a || ma=1
wait $b || ma=1
exit $ma
