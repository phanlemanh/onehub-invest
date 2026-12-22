#!/usr/bin/env bash
# m5-luot.sh — lượt đo thật AC-6 của hồ sơ pipeline-that-chia-phan, CHỈ chạy trên máy phát triển (M5) khi giám sát đã cấp khe.
# Chạy đúng lệnh của cổng (`cd pipeline && npm run test:that`) và ghi tệp đầu ra cho E6:
#   bam (băm hai tệp mã), vai, sha, DB lượt của khe khác lúc khởi, RAM/đĩa/tải trước và sau, mỗi phút một dòng tải máy kèm các DB
#   lượt đang sống (thấy được cả khe khác), toàn văn đầu ra, mã, giây, số DB của lượt còn lại sau khi xong.
#   bash _acceptance/pipeline-that-chia-phan/rang/m5-luot.sh <tệp ra>
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="${1:?thiếu tệp ra}"
cd "$GOC"
rm -f "$RA.out" "$RA.tai"  # phần dở của một lượt bị ngắt trước đó không được lẫn vào lượt này
DX=(docker exec -i -e PGPASSWORD=oneinvest one-invest-db)
dbSong() { "${DX[@]}" psql -U oneinvest -h localhost -q -At -d postgres -c "SELECT string_agg(datname, ',' ORDER BY datname) FROM pg_database WHERE datname ~ '^oneinvest_suite_[a-z0-9_]+_[0-9]+\$'"; }
ram() { docker stats --no-stream --format '{{.MemUsage}}' one-invest-db 2>/dev/null | head -1; }
dia() { "${DX[@]}" df -BG --output=avail /var/lib/postgresql | tail -1 | tr -dc '0-9'; }
tai() { sysctl -n vm.loadavg 2>/dev/null | tr -d '{}' | awk '{print $1, $2, $3}'; }
bam() { shasum -a 256 "$1" | cut -d' ' -f1; }
VAI=$(sed -nE 's/^(export[[:space:]]+)?VAI=//p' "${ONEHUB_HAI_MAY_TEP:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null | tail -1 | tr -d "\"' \r")
[ "$VAI" = may-phat-trien ] || { echo "m5-luot: vai «${VAI}» — lượt này chỉ chạy trên máy phát triển" >&2; exit 3; }
{
  echo "bam pipeline/chay-that.mjs $(bam pipeline/chay-that.mjs)"
  echo "bam db/db-thu.sh $(bam db/db-thu.sh)"
  echo "vai $VAI"
  echo "sha $(git rev-parse HEAD)"
  echo "khe_khac_db $(dbSong)"
  echo "ram_truoc $(ram)"
  echo "dia_truoc $(dia)"
  echo "tai_truoc $(tai)"
  echo "bat_dau $(date -u +%FT%TZ)"
} > "$RA"
( while sleep 60; do echo "tai_phut $(date -u +%FT%TZ) $(tai) | ram $(ram) | db $(dbSong)" >> "$RA.tai"; done ) &
MAY=$!
t0=$(date +%s)
echo "--- đầu ra ---" >> "$RA"
( cd pipeline && npm run test:that ) >> "$RA.out" 2>&1
ma=$?
giay=$(( $(date +%s) - t0 ))
kill "$MAY" 2>/dev/null
cat "$RA.out" >> "$RA"; rm -f "$RA.out"
echo "--- hết ---" >> "$RA"
[ -f "$RA.tai" ] && cat "$RA.tai" >> "$RA" && rm -f "$RA.tai"
sleep 5
# DB của lượt: DB thợ 1 (dòng «DB lượt …») và DB thợ phụ (dòng «thợ i sẵn sàng trên …»).
CUA=$(/usr/bin/grep -oE 'DB lượt oneinvest_suite_pipeline_that_[0-9]+|sẵn sàng trên oneinvest_suite_pipeline_that_p[0-9]+_[0-9]+' "$RA" | awk '{print $NF}' | sort -u | paste -sd, -)
CON=0
for d in ${CUA//,/ }; do
  n=$("${DX[@]}" psql -U oneinvest -h localhost -q -At -d postgres -c "SELECT count(*) FROM pg_database WHERE datname = '$d'")
  CON=$((CON + n))
done
{
  echo "ma $ma"
  echo "giay $giay"
  echo "ket_thuc $(date -u +%FT%TZ)"
  echo "db_cua_luot $CUA"
  echo "db_con_lai $CON"
  echo "ram_sau $(ram)"
  echo "dia_sau $(dia)"
  echo "tai_sau $(tai)"
} >> "$RA"
echo "m5-luot: mã $ma, $giay s, DB còn lại $CON — $RA"
exit "$ma"
