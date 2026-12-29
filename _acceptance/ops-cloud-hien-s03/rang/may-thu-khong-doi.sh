#!/usr/bin/env bash
# may-thu-khong-doi.sh — E8 (AC-8): trang Thu thập trên MÁY THU dựng bằng mã trước vòng và mã của cây trên cùng dữ liệu phải
# giống hệt từng ký tự ở năm trạng thái kênh. Không chạm DB. Gốc so = gốc chung của nhánh và origin/main.
#   --doi-chung   đổi nhãn «Kênh kết nối» ở bản sao mã của cây → phải thoát 1, «trang máy thu đổi: noi»
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
RANG="$ROOT/_acceptance/ops-cloud-hien-s03/rang"
VUNG=(app/src/components/ops/collections app/src/lib)
CAN=(app/src app/package.json app/tsconfig.json)
cd "$ROOT"
GOC="$(git merge-base HEAD origin/main)"
T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
mkdir -p "$T/truoc" "$T/sau"
git archive "$GOC" "${CAN[@]}" | tar -x -C "$T/truoc"
tar -c "${CAN[@]}" | tar -x -C "$T/sau"
for c in truoc sau; do ln -s "$ROOT/app/node_modules" "$T/$c/app/node_modules"; done
KHAC=$( { git diff --name-only "$GOC" -- "${VUNG[@]}"; git ls-files --others --exclude-standard -- "${VUNG[@]}"; } | sort -u | wc -l | tr -d ' ')
[ "$KHAC" = 0 ] && KHAC="cùng cây"
echo "gốc $GOC · tệp của vùng khác nhau: $KHAC"
if [ "${1:-}" = --doi-chung ]; then
  F="$T/sau/app/src/components/ops/collections/pipe-panels.tsx"
  perl -pi -e 's/Kênh kết nối/Kênh đang nối/g' "$F"
  ! cmp -s "$F" "$ROOT/app/src/components/ops/collections/pipe-panels.tsx" || { echo "khuôn đối chứng không khớp mã nguồn"; exit 2; }
fi
dung() { (cd "$T/$1/app" && node --import tsx "$RANG/dung-may-thu.mts" "$T/html-$1") >"$T/$1.log" 2>&1; }
dung truoc & a=$!
dung sau & b=$!
loi=0
wait "$a" || { echo "dựng mã trước vòng hỏng:"; tail -20 "$T/truoc.log"; loi=1; }
wait "$b" || { echo "dựng mã của cây hỏng:"; tail -20 "$T/sau.log"; loi=1; }
[ "$loi" = 0 ] || exit 1
giong=0; doi=0
for ca in noi dut do-tre chua-co-nhip canh-bao; do
  for c in truoc sau; do
    f="$T/html-$c/$ca.html"
    if [ "$(wc -m <"$f")" -lt 1000 ] || ! grep -q "Ống S03" "$f"; then echo "HTML «$ca» ($c) rỗng hay thiếu khung ống"; exit 1; fi
  done
  if cmp -s "$T/html-truoc/$ca.html" "$T/html-sau/$ca.html"; then giong=$((giong + 1)); else echo "trang máy thu đổi: $ca"; doi=1; fi
done
echo "$giong/5 giống hệt"
exit "$doi"
