#!/usr/bin/env bash
# GT6 E4, E6: test hàm thuần dungGiaTin (giá hiện hành, diện tích, tín hiệu, chuỗi lịch sử) rồi NĂM bản đột biến — mỗi bản phải làm đỏ đúng ô của nó (thông điệp
# ghim tên ô); bản nào lọt → «thước mù», thoát 1. Đột biến cấy trong cây riêng (cay-rieng.sh), tệp gốc chép lại và băm kiểm sau mỗi lần.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
cay_rieng CAY || exit 2; cd "$CAY/pipeline"
TAM="$(mktemp -d)"; TEP="lib/lich-su-gia.mjs"  # bash 3.2 của macOS: không dùng mảng kết hợp
for f in $TEP; do cp "$f" "$TAM/$(basename "$f")"; done; shasum -a 256 $TEP > "$TAM/bam"
tra_lai() { for f in $TEP; do cp "$TAM/$(basename "$f")" "$f"; done; shasum -a 256 -c "$TAM/bam" >/dev/null 2>&1 || { echo "ĐỎ: không trả lại được tệp gốc"; exit 3; }; }
trap 'tra_lai; rm -rf "$TAM"; cd "$ROOT"; cay_rieng_go "$CAY"' EXIT
RC=0; LOG="$TAM/log"
echo "== test hàm thuần"
if node --test scripts/lich-su-gia.test.mjs scripts/s03-len-cong.test.mjs > "$LOG" 2>&1; then
  grep -E "^ℹ (tests|pass|fail)" "$LOG"; echo "đạt: test hàm thuần"
else grep -E "^✖ |^ℹ (pass|fail)" "$LOG"; echo "ĐỎ: test hàm thuần"; RC=1; fi
dot_bien() { # $1 tên, $2 tệp, $3 chuỗi gốc, $4 chuỗi thay, $5 tên ô phải đỏ
  tra_lai
  grep -qF -- "$3" "$2" || { echo "ĐỎ: không tìm thấy chỗ đột biến «$1» — thước lệch mã"; RC=1; return; }
  python3 - "$2" "$3" "$4" <<'PY'
import sys; p,a,b=sys.argv[1:4]; t=open(p).read(); open(p,"w").write(t.replace(a,b,1))
PY
  node --test scripts/lich-su-gia.test.mjs > "$LOG" 2>&1
  if grep -E "^✖ " "$LOG" | grep -qF -- "$5"; then echo "đạt: đột biến «$1» bị bắt ở ô «$5»"
  else echo "ĐỎ: thước mù — đột biến «$1» không làm đỏ ô «$5»"; grep -E "^✖ " "$LOG" | head -3; RC=1; fi
}
F=lib/lich-su-gia.mjs
dot_bien "lấy giá bài đầu" $F 'doiGia ? (moiNhat(sap, (it) => it.priceVnd != null)?.priceVnd ?? null)' 'doiGia ? (items[0]?.priceVnd ?? null)' "GT6-AC-4 A→B: giá = B"
dot_bien "lấy diện tích bài đầu" $F 'const areaM2 = moiNhat(sap, (it) => it.areaM2 != null)?.areaM2 ?? null;' 'const areaM2 = items[0]?.areaM2 ?? null;' "GT6-AC-4 diện tích"
dot_bien "lấy diện tích bài đầu CÓ GHI" $F 'const areaM2 = moiNhat(sap, (it) => it.areaM2 != null)?.areaM2 ?? null;' 'const areaM2 = sap.find((it) => it.areaM2 != null)?.areaM2 ?? null;' "GT6-AC-4 hai diện tích khác nhau"
dot_bien "giá/m² là hằng số" $F 'Math.round(priceVnd / areaM2)' '1' "GT6-AC-4 diện tích"
dot_bien "previous là giá bài đầu" $F 'previousListPrice: cuoi?.previous ?? null' 'previousListPrice: cuoi ? originalListPrice : null' "GT6-AC-6 đổi hai lần: previous_list_price"
[ $RC = 0 ] && echo "XANH: lich-su-gia" || echo "ĐỎ: lich-su-gia"
exit $RC
