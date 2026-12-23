#!/usr/bin/env bash
# GT6 E2, E3: test hàm thuần (lớp mã, gom hai tầng, gộp đổi giá) rồi SÁU bản đột biến — mỗi bản phải làm đỏ đúng ô của nó (thông điệp
# ghim tên ô); bản nào lọt → «thước mù», thoát 1. Đột biến cấy trong cây riêng (cay-rieng.sh), tệp gốc chép lại và băm kiểm sau mỗi lần.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT"
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
cay_rieng CAY || exit 2; cd "$CAY/pipeline"
TAM="$(mktemp -d)"; TEP="lib/gom-tin-ma.mjs lib/gom-tin-hai-tang.mjs"  # bash 3.2 của macOS: không dùng mảng kết hợp
for f in $TEP; do cp "$f" "$TAM/$(basename "$f")"; done; shasum -a 256 $TEP > "$TAM/bam"
tra_lai() { for f in $TEP; do cp "$TAM/$(basename "$f")" "$f"; done; shasum -a 256 -c "$TAM/bam" >/dev/null 2>&1 || { echo "ĐỎ: không trả lại được tệp gốc"; exit 3; }; }
trap 'tra_lai; rm -rf "$TAM"; cd "$ROOT"; cay_rieng_go "$CAY"' EXIT
RC=0; LOG="$TAM/log"
echo "== test hàm thuần"
if node --test scripts/gom-tin-ma.test.mjs scripts/gom-tin-hai-tang.test.mjs scripts/gom-tin-doi-gia.test.mjs > "$LOG" 2>&1; then
  grep -E "^ℹ (tests|pass|fail)" "$LOG"; echo "đạt: test hàm thuần"
else grep -E "^✖ |^ℹ (pass|fail)" "$LOG"; echo "ĐỎ: test hàm thuần"; RC=1; fi
dot_bien() { # $1 tên, $2 tệp, $3 chuỗi gốc, $4 chuỗi thay, $5 tên ô phải đỏ
  tra_lai
  grep -qF -- "$3" "$2" || { echo "ĐỎ: không tìm thấy chỗ đột biến «$1» — thước lệch mã"; RC=1; return; }
  python3 - "$2" "$3" "$4" <<'PY'
import sys; p,a,b=sys.argv[1:4]; t=open(p).read(); open(p,"w").write(t.replace(a,b,1))
PY
  node --test scripts/gom-tin-doi-gia.test.mjs > "$LOG" 2>&1
  if grep -E "^✖ " "$LOG" | grep -qF -- "$5"; then echo "đạt: đột biến «$1» bị bắt ở ô «$5»"
  else echo "ĐỎ: thước mù — đột biến «$1» không làm đỏ ô «$5»"; grep -E "^✖ " "$LOG" | head -3; RC=1; fi
}
dot_bien "bỏ giá cho cả mã toa" lib/gom-tin-ma.mjs 'new Set(["toa-can",' 'new Set(["toa", "toa-can",' "GT6-AC-2 chỉ khác giá, mã toa →"
dot_bien "bỏ điều kiện tầng của trục" lib/gom-tin-hai-tang.mjs '...(theoTang ? [tang.v] : [])' '...([])' "GT6-AC-3 khác tầng"
dot_bien "coi tên toà là mã căn đầy đủ" lib/gom-tin-ma.mjs 'new Set(["toa-can",' 'new Set(["toa-hoac-can", "toa-can",' "GT6-AC-2 mã dạng tên toà S1.06, khác tầng"
dot_bien "tên toà không cần mọi bài ghi tầng" lib/gom-tin-hai-tang.mjs '(lop.has("toa-truc") || lop.has("toa-hoac-can")) && moiBaiCoTang' '((lop.has("toa-truc") && moiBaiCoTang) || lop.has("toa-hoac-can"))' "GT6-AC-2 tên toà, một bài trong tin thiếu tầng"
dot_bien "trục không cần mọi bài ghi tầng" lib/gom-tin-hai-tang.mjs '(lop.has("toa-truc") || lop.has("toa-hoac-can")) && moiBaiCoTang' '(lop.has("toa-truc") || (lop.has("toa-hoac-can") && moiBaiCoTang))' "GT6-AC-3 trục, một bài trong tin thiếu tầng"
dot_bien "bỏ lấp trường cụm (bắc cầu)" lib/gom-tin-hai-tang.mjs 'for (const k of TRUONG_CUM) if (c.f[k] == null) c.f[k] = x.f[k];' '' "GT6 RF-1"
[ $RC = 0 ] && echo "XANH: ham-gom" || echo "ĐỎ: ham-gom"
exit $RC
