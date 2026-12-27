#!/usr/bin/env bash
# may-thu.sh — HT85 E7 (AC-7): đo lượt đồng bộ thật trên bản chép DB máy thu, CHỈ ở M5. Bản chép và DB đóng vai cloud nằm trong cụm PostGIS dùng
# một lần (db/db-thu.sh --chay-trong), xoá khi xong; nguồn oneinvest_may_thu chỉ được đọc. Không gọi cloud thật, không đọc khoá nào.
# Thoát 0 đạt · 1 đỏ · 2 không phải M5, thiếu nguồn, ổ chứa DB (ổ Colima, đọc trong container, không phải ổ của máy) còn dưới 60 GB lúc bắt đầu hay dưới 40 GB giữa chừng · 3 lượt đo thiếu bảng so với lượt thật.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA
TEP="${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}"
VAI=""; [ -f "$TEP" ] && VAI=$(sed -n 's/^VAI=//p' "$TEP" | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "may-thu: chỉ chạy trên M5 (vai máy này: «${VAI:-chưa khai}»)" >&2; exit 2; }
o_con() { docker exec one-invest-db df -BG --output=avail /var/lib/postgresql 2>/dev/null | tail -1 | tr -dc 0-9; }
export -f o_con
CON=$(o_con)
[ "${CON:-0}" -ge 60 ] || { echo "may-thu: ổ DB còn ${CON:-?} GB, cần từ 60 GB để chép DB" >&2; exit 2; }
docker exec -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -At -d postgres \
  -c "SELECT 1 FROM pg_database WHERE datname = 'oneinvest_may_thu'" | /usr/bin/grep -q 1 || { echo "may-thu: không có DB oneinvest_may_thu" >&2; exit 2; }
TAM=$(mktemp -d "${TMPDIR:-/tmp}/ht85-mt.XXXXXX")
trap 'rm -rf "$TAM"' EXIT
# Mã đối chứng bộ nhớ: gốc chung với main, là mã đồng bộ trước hàng này.
NEN=$(git merge-base HEAD origin/main) || exit 2
mkdir -p "$TAM/nen" && git archive "$NEN" pipeline scripts db agent/src 2>/dev/null | tar -x -C "$TAM/nen" || exit 2
[ ! -e "$TAM/nen/pipeline/lib/chan-xoa-cloud.mjs" ] || { echo "may-thu: mã đối chứng đã có HT85, phép so bộ nhớ không còn nghĩa" >&2; exit 2; }
ln -s "$(cd pipeline/node_modules && pwd -P)" "$TAM/nen/pipeline/node_modules" || exit 2
echo "may-thu: mã đối chứng ${NEN:0:9}; ổ DB còn ${CON} GB; bắt đầu $(date -u +%FT%TZ)"
# Canh ổ DB trong lúc chạy: còn dưới 40 GB (hay hai lần liền không đọc được) thì dừng phép đo; db-thu.sh xoá cụm, trả lại chỗ.
bash db/db-thu.sh oneinvest_suite_ht85_mt --chay-trong bash -c '
  node --max-old-space-size=12000 _acceptance/bat-lai-dong-bo-tang-dan/probes/may-thu.mjs "$1" & P=$!; THAP=""
  while kill -0 "$P" 2>/dev/null; do
    C=$(o_con); [ -n "$C" ] || { sleep 2; C=$(o_con); }
    { [ -z "$THAP" ] || [ "${C:-0}" -lt "$THAP" ]; } && { THAP="${C:-0}"; echo "may-thu: ổ DB thấp nhất tới lúc này ${THAP} GB ($(date -u +%TZ))"; }
    [ "${C:-0}" -ge 40 ] || { echo "may-thu: ổ DB còn ${C:-?} GB, dưới 40 GB, dừng phép đo" >&2; kill "$P"; wait "$P" 2>/dev/null; exit 2; }
    sleep 5
  done
  wait "$P"' _ "$TAM/nen/pipeline/sync-cloud.mjs"
