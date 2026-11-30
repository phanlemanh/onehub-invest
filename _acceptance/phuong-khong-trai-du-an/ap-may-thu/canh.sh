#!/usr/bin/env bash
# canh.sh — chờ khung trống trước khi áp 143 (hay chạy 143-lui.sql) lên DB máy thu: không lượt nạp S03 nào đang giữ phiên hoạt
# động trên oneinvest (transform, resolve_offer_fields, phuong-tu-du-an) và đồng hồ không sát mốc lượt nạp nhanh 15′
# (phút mod 15 trong 3…11). Thoát 0 khi trống; chờ tối đa CANH_PHUT (mặc định 30) rồi thoát 4. Chỉ đọc.
set -euo pipefail
HET=$(( $(date +%s) + ${CANH_PHUT:-30} * 60 ))
DOC=(docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db
  psql -U oneinvest -h localhost -d oneinvest -At -X)
while :; do
  m=$(( 10#$(date +%M) % 15 ))
  ban=$("${DOC[@]}" -c "SELECT count(*) FROM pg_stat_activity WHERE datname = 'oneinvest' AND pid <> pg_backend_pid()
          AND state <> 'idle' AND (query ILIKE '%resolve_offer_fields%' OR query ILIKE '%sale_offer_records%'
                                   OR query ILIKE '%field_assertions%' OR state = 'idle in transaction')")
  if [ "$ban" = "0" ] && [ "$m" -ge 3 ] && [ "$m" -le 11 ]; then echo "canh: trống (phút mod 15 = $m)"; exit 0; fi
  [ "$(date +%s)" -ge "$HET" ] && { echo "canh: quá ${CANH_PHUT:-30}′ chưa có khung trống (bận $ban, phút mod 15 = $m)" >&2; exit 4; }
  sleep 20
done
