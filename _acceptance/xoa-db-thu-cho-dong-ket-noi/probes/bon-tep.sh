#!/usr/bin/env bash
# bon-tep.sh — bốn tệp test của app vừa dùng pool của app vừa xoá DB thử, chạy thật trên cụm dùng một lần. Gọi qua chay.sh.
# Mỗi tệp: thoát 0, số ca xanh và bỏ qua bằng moc-ca.txt «<tệp> <xanh> <bỏ qua>», và phải thấy DB thử của nó xuất hiện trong lúc chạy.
# Cuối lượt: không sót DB oneinvest_dbv_* nào. Đối chứng của phép liệt kê: thấy được một DB vừa tạo.
set -uo pipefail
MOC="$(cd "$(dirname "$0")" && pwd)/moc-ca.txt"; cd "$(dirname "$0")/../../.." || exit 2
[ -n "${DB_THU_CONTAINER:-}" ] && [ -n "${DBV_PG_SERVER:-}" ] || { echo "bon-tep: gọi qua chay.sh" >&2; exit 2; }
q() { docker exec -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -U oneinvest -h localhost -q -At -d postgres -c "$1"; }
ds() { q "SELECT datname FROM pg_database WHERE datname LIKE 'oneinvest\_dbv\_%' ORDER BY 1"; }
q "CREATE DATABASE oneinvest_dbv_xdt_doichung" && ds | /usr/bin/grep -qx oneinvest_dbv_xdt_doichung || { echo "HỎNG đối chứng: phép liệt kê không thấy DB vừa tạo"; exit 2; }
q "DROP DATABASE oneinvest_dbv_xdt_doichung" || exit 2
loi=0; ra="$(mktemp)"; thay="$(mktemp)"; trap 'rm -f "$ra" "$thay"' EXIT
for t in thuoc-tinh-can-giu-cho thuoc-tinh-can-rut thuoc-tinh-can danh-ba-ops-dot1; do
  : > "$thay"; ( while :; do ds >> "$thay" 2>/dev/null; sleep 0.3; done ) & soi=$!
  t0=$(date +%s); (cd app && exec node --import tsx --test --test-concurrency=1 --test-reporter=spec "tests/$t.test.tsx") > "$ra" 2>&1; ma=$?
  kill $soi 2>/dev/null; wait $soi 2>/dev/null
  nay="$t $(sed -n 's/^ℹ pass //p' "$ra") $(sed -n 's/^ℹ skipped //p' "$ra")"; n=$(sort -u "$thay" | /usr/bin/grep -c .); cat_=$(/usr/bin/grep -c 'xoaDbThu .*: còn ' "$ra")
  if [ $ma -eq 0 ] && /usr/bin/grep -qxF "$nay" "$MOC" && [ "$n" -gt 0 ]; then k=ĐẠT; else k=HỎNG; loi=1; /usr/bin/grep -E '^ *✖|Error:' "$ra" | head -12 | cut -c1-240; fi
  echo "$k $nay · mốc «$(/usr/bin/grep "^$t " "$MOC")» · mã $ma · $(( $(date +%s) - t0 ))s · DB thử thấy $n · lần phải cắt phiên $cat_"
done
sot="$(ds)" || { echo "HỎNG không liệt kê được DB cuối lượt"; exit 2; }
if [ -z "$sot" ]; then echo "ĐẠT không sót DB thử"; else echo "HỎNG sót DB thử: $(echo "$sot" | /usr/bin/grep -c .)"; loi=1; fi
exit $loi
