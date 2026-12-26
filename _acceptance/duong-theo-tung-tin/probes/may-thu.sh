#!/usr/bin/env bash
# may-thu.sh <bang-nhau|do-phuong|thoi-gian|tat-ca> [--nhap] — PL22 E2, E3, E5: đo trên bản chép DB máy thu, CHỈ ở M5. Hai bản sao nằm trong cụm
# PostGIS dùng một lần, xoá khi xong; nguồn oneinvest_may_thu chỉ được đọc. Không gọi cloud, không đọc khoá. Chỉ in số đếm, giây, tên cột.
# --nhap: đo sớm khi HT85, HT98 chưa vào main; bản dvhc.mjs của HT98 đặt ở discovery/nhap-dvhc.mjs (không commit) thì chép vào cả hai cây.
# Thoát 0 đạt · 1 đỏ · 2 gõ sai hay không phải M5 · 3 thiếu bản chép, thiếu ổ, thiếu cây đối chứng, hay máy bận (đo lại).
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_)'); do unset "$B"; done
case "${1:-}" in bang-nhau|do-phuong|thoi-gian|tat-ca) ;; *) echo "may-thu: cần bang-nhau, do-phuong, thoi-gian hay tat-ca"; exit 2 ;; esac
VAI=$(sed -n 's/^VAI=//p' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "may-thu: chỉ chạy trên M5 (vai máy này: «${VAI:-chưa khai}»)" >&2; exit 2; }
o_con() { docker exec one-invest-db df -BG --output=avail /var/lib/postgresql 2>/dev/null | tail -1 | tr -dc 0-9; }
export -f o_con
CON=$(o_con)
[ "${CON:-0}" -ge 60 ] || { echo "may-thu: ổ DB còn ${CON:-?} GB, cần từ 60 GB" >&2; exit 3; }
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At -d postgres \
  -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" | /usr/bin/grep -q 1 || { echo "may-thu: không có DB oneinvest_may_thu" >&2; exit 3; }
TAM=$(mktemp -d "${TMPDIR:-/tmp}/pl22-mt.XXXXXX")
trap 'rm -rf "$TAM"' EXIT
bash _acceptance/duong-theo-tung-tin/probes/cay-doi-chung.sh "$TAM/cu" ${2:+"$2"} > "$TAM/sha" || exit 3
mkdir -p "$TAM/moi/db" && cp -R db/migrations "$TAM/moi/db/" && tar -c --exclude node_modules --exclude logs -f - pipeline | tar -x -C "$TAM/moi" || exit 3
ln -s "$(cd pipeline/node_modules && pwd -P)" "$TAM/moi/pipeline/node_modules" || exit 3
HT98=_acceptance/duong-theo-tung-tin/discovery/nhap-dvhc.mjs
if [ "${2:-}" = --nhap ] && [ -f "$HT98" ]; then cp "$HT98" "$TAM/cu/pipeline/lib/dvhc.mjs"; cp "$HT98" "$TAM/moi/pipeline/lib/dvhc.mjs"; echo "may-thu: NHÁP, hai cây cùng mang bản dò xã cũ của HT98"; fi
echo "may-thu: đối chứng $(tail -1 "$TAM/sha"); ổ DB còn ${CON} GB; bắt đầu $(date -u +%FT%TZ)"
bash db/db-thu.sh oneinvest_suite_pl22_mt --chay-trong bash -c '
  set -o pipefail
  docker exec -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -q -U oneinvest -h localhost -d postgres -c "CREATE DATABASE oneinvest_pl22_a TEMPLATE template0" || exit 3
  docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost --no-owner --no-acl --exclude-extension=pg_cron --exclude-schema=cron \
    --exclude-table-data=stg_calendar --exclude-table-data=stg_abnb_nights --exclude-table-data=nights oneinvest_may_thu \
    | docker exec -i -e PGPASSWORD=oneinvest "$DB_THU_CONTAINER" psql -U oneinvest -h localhost -q -v ON_ERROR_STOP=1 -d oneinvest_pl22_a >/dev/null || exit 3
  echo "may-thu: chép xong $(date -u +%FT%TZ)"
  node _acceptance/duong-theo-tung-tin/probes/may-thu.mjs "$@" & P=$!
  while kill -0 "$P" 2>/dev/null; do
    C=$(o_con); [ -n "$C" ] || { sleep 2; C=$(o_con); }
    [ "${C:-0}" -ge 40 ] || { echo "may-thu: ổ DB còn ${C:-?} GB, dưới 40 GB, dừng phép đo" >&2; kill "$P"; wait "$P" 2>/dev/null; exit 3; }
    sleep 5
  done
  wait "$P"' _ "$1" "$TAM/cu" "$TAM/moi" "${2:-}"
