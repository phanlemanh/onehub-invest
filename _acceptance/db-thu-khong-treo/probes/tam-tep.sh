#!/usr/bin/env bash
# tam-tep.sh <xanh|cay-loi> — tám tệp test thật trên Postgres thật (DB của riêng lượt; M5, hay Mac mini khi giữ s4).
# xanh: mỗi tệp chạy thường, phải xanh. cay-loi: DBV_TRAN_MS=1 làm mọi lượt dựng lược đồ quá trần; mỗi tệp phải ĐỎ vì trần giờ và tự thoát
# trong 120 giây. Cả hai: danh sách DB oneinvest_dbv_* trước và sau phải giống nhau (không xoá DB sót có sẵn).
set -uo pipefail
CHE_DO="${1:-}"; case "$CHE_DO" in xanh|cay-loi) ;; *) echo "cách dùng: tam-tep.sh xanh|cay-loi" >&2; exit 2;; esac
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$GOC" || exit 2
if [ -z "${DTT_TRONG:-}" ]; then exec env DTT_TRONG=1 bash db/db-thu.sh oneinvest_suite_dtt --chay bash "$0" "$CHE_DO"; fi
ds() { docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At -d postgres -c "SELECT datname FROM pg_database WHERE datname LIKE 'oneinvest\_dbv\_%' ORDER BY 1"; }
TRUOC="$(ds)" || { echo "tam-tep: không liệt kê được DB" >&2; exit 2; }
LOI=0; RA="$(mktemp)"; trap 'rm -f "$RA"' EXIT
P=pipeline/scripts
for t in $P/du-an-tren-tin-s03.test.mjs $P/hang-gia.test.mjs $P/phuong-khong-trai-du-an.test.mjs $P/phuong-tu-du-an.test.mjs \
  $P/truong-du-an-tren-tin.test.mjs $P/danh-ba-s09.itest.mjs $P/danh-ba-vat-the.itest.mjs app/tests/hang-gia-doc.test.tsx; do
  T0=$(date +%s)
  if [ "$CHE_DO" = cay-loi ]; then export DBV_TRAN_MS=1; TRAN=120; else unset DBV_TRAN_MS; TRAN=1500; fi
  IMP=""; DIR=.; TEP="$t"
  case "$t" in app/*) DIR=app; TEP="${t#app/}"; IMP="--import tsx";; pipeline/*) DIR=pipeline; TEP="${t#pipeline/}";; esac
  # shellcheck disable=SC2086
  (cd "$DIR" && exec perl -e 'alarm shift; exec @ARGV' "$TRAN" node $IMP --test --test-concurrency=1 --test-reporter=spec "$TEP") >"$RA" 2>&1
  MA=$?; S=$(( $(date +%s) - T0 ))
  SO="$(/usr/bin/grep -E '^ℹ (pass|fail|skipped) ' "$RA" | tr '\n' ' ')"
  if [ "$CHE_DO" = xanh ]; then [ "$MA" -eq 0 ] && /usr/bin/grep -Eq '^ℹ pass [1-9]' "$RA"; else [ "$MA" -eq 1 ] && /usr/bin/grep -q 'dựng lược đồ quá 1 ms' "$RA"; fi
  if [ $? -eq 0 ]; then K=ĐẠT; else K=HỎNG; LOI=1; tail -25 "$RA"; fi
  echo "$K $t · mã $MA · ${S}s · $SO"
done
if [ "$(ds)" = "$TRUOC" ]; then echo "ĐẠT không sót DB thử"; else echo "HỎNG sót DB thử"; diff <(echo "$TRUOC") <(ds); LOI=1; fi
exit $LOI
