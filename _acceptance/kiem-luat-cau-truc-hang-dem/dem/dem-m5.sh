#!/usr/bin/env bash
# dem-m5.sh — chạy dem-so.sql một lần trên bản chép DB máy thu ở M5, chỉ đọc. Gọi qua khe phụ (may-phu.mjs), không chạy được ở máy thu.
# Kết quả: .acceptance-runs/kiem-luat-cau-truc-hang-dem/dem-so.txt (không vào git).
set -uo pipefail
cd "$(dirname "$0")/../../.."
VAI_FILE="$HOME/.config/onehub/hai-may.env"
grep -qE '^VAI=["'"'"']?may-phat-trien' "$VAI_FILE" 2>/dev/null || { echo "DỪNG: máy này không phải M5, không chạy câu đếm"; exit 3; }
MUC=$(sysctl -n kern.memorystatus_vm_pressure_level); TAI=$(sysctl -n vm.loadavg | awk '{print $2}' | tr ',' '.')
echo "máy: tải 1 phút $TAI · mức bộ nhớ $MUC"
awk -v t="$TAI" 'BEGIN{exit !(t<9)}' && [ "$MUC" = 1 ] || { echo "DỪNG: máy đang bận"; exit 4; }
DB=oneinvest_may_thu
q() { docker exec -i -e PGPASSWORD=oneinvest -e PGOPTIONS='-c default_transaction_read_only=on' one-invest-db psql -U oneinvest -h localhost -d "$DB" -X "$@"; }
CHEP=$(q -Atc "select shobj_description(oid,'pg_database')::jsonb->>'chep_luc' from pg_database where datname=current_database()") || exit 5
echo "bản chép: $CHEP"
[ "$CHEP" = "${1:?thiếu chep_luc}" ] || { echo "DỪNG: bản chép khác bản được giao"; exit 6; }
RA=.acceptance-runs/kiem-luat-cau-truc-hang-dem; mkdir -p "$RA"
{ echo "bản chép: $CHEP"; echo "chạy lúc: $(date -u +%Y-%m-%dT%H:%M:%SZ)"; q -v ON_ERROR_STOP=0 < _acceptance/kiem-luat-cau-truc-hang-dem/dem/dem-so.sql 2>&1; } > "$RA/dem-so.txt" 2>&1
echo "xong lúc: $(date -u +%Y-%m-%dT%H:%M:%SZ)" | tee -a "$RA/dem-so.txt"
echo "dòng luật: $(grep -cE '^luat ' "$RA/dem-so.txt") · dòng lỗi: $(grep -c 'ERROR' "$RA/dem-so.txt")"
