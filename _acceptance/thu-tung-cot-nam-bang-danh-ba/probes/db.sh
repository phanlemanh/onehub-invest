#!/usr/bin/env bash
# db.sh — HT109: chạy ca của bộ thử năm bảng trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong). Không chạm DB máy thu, không gọi cloud.
#   bash _acceptance/thu-tung-cot-nam-bang-danh-ba/probes/db.sh tung-cot,cot-la | chieu-do | them-xoa,duy-nhat | lenh-so,chen-vao | bo-sot,khong-bao-oan,tep-nho,ma-thoat
# Thoát 0 mọi ca nêu tên đạt, không ca nào bị bỏ qua · 1 có ca đỏ, thiếu hay bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER
[[ "${1:-}" =~ ^[a-z-]+(,[a-z-]+)*$ ]] || { echo "db.sh: cần tên ca, cách nhau dấu phẩy"; exit 2; }
RA="$(mktemp -d "${TMPDIR:-/tmp}/ht109-db.XXXXXX")"; trap 'rm -rf "$RA"' EXIT
bash db/db-thu.sh oneinvest_suite_ht109 --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
  --test-name-pattern="^HT109/(0 |(${1//,/|}):)" pipeline/sync-cloud-nam-bang-pg.test.mjs 2>&1 | tee "$RA/ra"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
for C in ${1//,/ }; do /usr/bin/grep -qE "^ *✔ HT109/$C:" "$RA/ra" || { echo "db.sh: thiếu ca HT109/$C"; exit 1; }; done
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA/ra" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
echo "db.sh: đạt ($1)"
