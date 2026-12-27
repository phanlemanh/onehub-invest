#!/usr/bin/env bash
# HT93: chạy các ca của một tiêu chí và đếm ca ĐÃ CHẠY theo tiền tố — mẫu không khớp ca nào thì node --test vẫn thoát 0, nên phải tự đếm.
#   ca.sh bang      AC-1    ·    ca.sh bat-lai   AC-3
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
J=scripts/canh-bao-job.test.mjs
M=scripts/canh-bao-bo-lich-s16.test.mjs
T=$(mktemp -d) || exit 2
trap 'rm -rf "${T:?}"' EXIT

# dem <tệp> <tiền tố> <tối thiểu>: thoát 0 khi mọi ca có tiền tố xanh, không bỏ qua, và đủ số.
dem() {
  local ra ma chay bo hong
  ra=$(node --test --test-reporter=tap --test-name-pattern "^$2" "$1" 2>&1); ma=$?
  chay=$(grep -cE "^ok [0-9]+ - $2" <<<"$ra")
  bo=$(grep -cE "^(not )?ok [0-9]+ - $2.*# (SKIP|TODO)" <<<"$ra")
  hong=$(grep -E "^not ok [0-9]+ - $2" <<<"$ra")
  if [ -n "$hong" ] || { [ "$ma" -ne 0 ] && [ "$chay" -gt 0 ]; }; then
    echo "ĐỎ «$2»: ${hong:-node --test thoát $ma}"
    grep -E "^ +(error|message):|AssertionError" <<<"$ra" | head -5
    return 1
  fi
  if [ "$chay" -eq 0 ]; then echo "ĐỎ «$2»: không ca nào chạy"; return 1; fi
  if [ "$bo" -ne 0 ]; then echo "ĐỎ «$2»: $bo ca bỏ qua"; return 1; fi
  if [ "$chay" -lt "$3" ]; then echo "ĐỎ «$2»: $chay ca, cần ít nhất $3"; return 1; fi
  echo "xanh «$2»: $chay ca"
}

case "${1:-}" in
  bang) VIEC=("$J|VH5-AC-3 |1" "$J|VH5-AC-4 |1" "$J|VH5-AC-8 |1" "$J|VH5-AC-9 chuỗi trích|1" "$M|HT93-AC-1 |1") ;;
  bat-lai) VIEC=("$M|HT93-AC-3 |3") ;;
  *) echo "ca.sh: đối số là «bang» hay «bat-lai»"; exit 2 ;;
esac

# Chiều đỏ của bộ đếm: tiền tố không có ca nào phải đỏ với đúng chữ ấy.
r=$(dem "$M" "HT93-AC-99 " 1) && { echo "ĐỎ: bộ đếm cho qua một tiền tố không có ca nào"; exit 1; }
[[ "$r" == *"không ca nào chạy"* ]] || { echo "ĐỎ: bộ đếm đỏ sai lý do: $r"; exit 1; }
echo "chiều đỏ bộ đếm: $r"

i=0
pids=()
for v in "${VIEC[@]}"; do
  IFS='|' read -r tep tien it <<<"$v"
  dem "$tep" "$tien" "$it" >"$T/$i" &
  pids+=($!)
  i=$((i + 1))
done
loi=0
for p in "${pids[@]}"; do wait "$p" || loi=1; done
for ((k = 0; k < i; k++)); do cat "$T/$k"; done
if [ "$loi" -eq 0 ]; then echo "ĐẠT $1"; else echo "KHÔNG ĐẠT $1"; fi
exit "$loi"
