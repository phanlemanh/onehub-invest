#!/usr/bin/env bash
# E5 · AC-5: sáu script của kho trỏ bố cục Delivery Loop 3.10.0 — K4 đạt, scripts/ không còn chuỗi kit cũ ngoài tệp chép, hai tệp test xanh.
set -uo pipefail
ROOT="$(git rev-parse --show-toplevel)"; cd "$ROOT" || exit 2
CK="${CK:-$HOME/.claude/plugins/marketplaces/delivery-loop/migration/chuyen-kho/chuyen-kho.mjs}"
[ -f "$CK" ] || { echo "thiếu tiền đề: không có $CK — chưa cài chợ delivery-loop (bước 5)"; exit 2; }
fail=0
ok()  { echo "ok   HT65-AC-5 $*"; }
bad() { echo "FAIL HT65-AC-5 $*"; fail=1; }

# Tệp chép của kit (danh sách chép CI + opportunity-template): được phép mang chuỗi cũ trong chú thích dẫn nguồn.
CHEP="$(node --input-type=module -e "import('$ROOT/_acceptance/nang-kit-delivery-loop-3-9-0/probes/lib.mjs').then(m=>console.log(m.danhSachChep().map(x=>x.tep).join('\n')))")"
# quet <thư mục gốc>: in tệp dưới scripts/ còn chuỗi acceptance-gate-kit mà không phải tệp chép kit.
quet() {
  ( cd "$1" && grep -rl "acceptance-gate-kit" scripts/ 2>/dev/null ) | while read -r f; do
    printf '%s\n' "$CHEP" | grep -qxF "$f" || echo "$f"
  done
}

k4="$(node "$CK" --kho "$ROOT" 2>&1 | grep '^K4:')"
case "$k4" in "K4: ĐẠT"*) ok "K4 đạt" ;; *) bad "K4 chưa đạt: ${k4:0:200}" ;; esac

con="$(quet "$ROOT")"
if [ -z "$con" ]; then ok "scripts/ không còn acceptance-gate-kit ngoài tệp chép kit"; else bad "còn chuỗi kit cũ: $(echo $con)"; fi

out="$(node --test scripts/design-floor-vung.test.mjs scripts/don-hex-tho.test.mjs 2>&1)"; rc=$?
nf="$(echo "$out" | sed -n 's/^ℹ fail //p')"; ns="$(echo "$out" | sed -n 's/^ℹ skipped //p')"
if [ $rc -eq 0 ] && [ "$nf" = "0" ]; then ok "node --test design-floor-vung + don-hex-tho: # fail 0, skipped ${ns:-?}"
else bad "node --test hai tệp: rc=$rc fail=${nf:-?}"; fi

# Chiều đỏ: cùng hàm quét trên thư mục tạm có bản glossary chèn lại chuỗi cũ.
tam="$(mktemp -d)"; trap 'rm -rf "$tam"' EXIT
mkdir -p "$tam/scripts/glossary"
sed 's#plugins/cache/delivery-loop/acceptance-gate#plugins/cache/acceptance-gate-kit/acceptance-gate#' scripts/glossary/acceptance.mjs > "$tam/scripts/glossary/acceptance.mjs"
pha="$(quet "$tam")"
if [ "$pha" = "scripts/glossary/acceptance.mjs" ]; then ok "bản phá chuoi-cu đỏ: $pha"; else bad "bản phá chuoi-cu không đỏ (quét ra: '${pha}')"; fi
exit $fail
