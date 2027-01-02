#!/usr/bin/env bash
# tai.sh giong-goi | tai-that — HT130 E3b (AC-3) và E6 (AC-6). Mọi DB nằm trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong), xoá khi xong.
#   giong-goi   dữ liệu nhỏ dựng từ migration; chạy ở M5 hay CI, không chạy trên máy thu
#   tai-that    CHỈ ở M5, trên bản chép DB máy thu không quá ba ngày tuổi; nguồn oneinvest_may_thu chỉ được đọc
# Không gọi cloud thật, không đọc khoá nào. Thoát 0 đạt · 1 đỏ · 2 sai máy, thiếu nguồn, bản chép cũ, hay ổ DB thiếu chỗ.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA CLOUD_SYNC_HEAP_MB NODE_OPTIONS
VIEC="${1:-}"
TAI=_acceptance/chua-bo-nho-cho-luot-dong-bo/probes/tai.mjs
TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
VAI=""; [ -f "$TEP" ] && VAI=$(sed -n 's/^VAI=//p' "$TEP" | tail -1 | tr -d "\"' ")
case "$VIEC" in
  giong-goi)
    [ "$VAI" != may-thu ] || { echo "tai: không chạy trên máy thu" >&2; exit 2; }
    exec bash db/db-thu.sh oneinvest_suite_ht130g --chay-trong node "$TAI" giong-goi ;;
  tai-that) ;;
  *) echo "tai: giong-goi | tai-that" >&2; exit 2 ;;
esac
[ "$VAI" = may-phat-trien ] || { echo "tai: tai-that chỉ chạy trên M5 (vai máy này: «${VAI:-chưa khai}»)" >&2; exit 2; }
GHI=$(docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At -d postgres \
  -c "SELECT shobj_description(oid, 'pg_database') FROM pg_database WHERE datname = 'oneinvest_may_thu'") || { echo "tai: không hỏi được DB" >&2; exit 2; }
LUC=$(printf '%s' "$GHI" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const l=JSON.parse(s).chep_luc,t=(Date.now()-Date.parse(l))/864e5;if(!(t>=0))process.exit(1);console.log(l,t.toFixed(2));process.exit(t<=3?0:3)}catch{process.exit(1)}})')
case $? in
  0) echo "tai: bản chép DB máy thu lúc ${LUC% *}, tuổi ${LUC#* } ngày" ;;
  3) echo "tai: bản chép DB máy thu lúc ${LUC% *}, tuổi ${LUC#* } ngày, quá ba ngày" >&2; exit 2 ;;
  *) echo "tai: không có DB oneinvest_may_thu, hay không đọc được giờ chép" >&2; exit 2 ;;
esac
o_con() { docker exec one-invest-db df -BG --output=avail /var/lib/postgresql 2>/dev/null | tail -1 | tr -dc 0-9; }
export -f o_con
CON=$(o_con)
[ "${CON:-0}" -ge 60 ] || { echo "tai: ổ DB còn ${CON:-?} GB, cần từ 60 GB để chép DB" >&2; exit 2; }
echo "tai: ổ DB còn ${CON} GB; bắt đầu $(date -u +%FT%TZ)"
# Canh ổ DB trong lúc chạy: còn dưới 40 GB (hay hai lần liền không đọc được) thì dừng phép đo; db-thu.sh xoá cụm, trả lại chỗ.
bash db/db-thu.sh oneinvest_suite_ht130t --chay-trong bash -c '
  node "$1" tai-that & P=$!
  trap "kill $P 2>/dev/null; exit 143" TERM INT
  while kill -0 "$P" 2>/dev/null; do
    C=$(o_con); [ -n "$C" ] || { sleep 2; C=$(o_con); }
    [ "${C:-0}" -ge 40 ] || { echo "tai: ổ DB còn ${C:-?} GB, dưới 40 GB, dừng phép đo" >&2; kill "$P"; wait "$P" 2>/dev/null; exit 2; }
    sleep 5
  done
  wait "$P"' _ "$TAI"
