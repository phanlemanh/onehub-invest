#!/usr/bin/env bash
# db.sh — HT85: chạy các ca chạm DB của một tiêu chí trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong), không chạm DB máy thu, không gọi cloud.
#   bash _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh HT85-AC-1      một tiêu chí
#   bash _acceptance/bat-lai-dong-bo-tang-dan/probes/db.sh tat-ca         mọi ca HT85 chạm DB
# Thoát 0 mọi ca đạt · 1 có ca đỏ · 2 gõ sai · 3 không ca nào khớp tên.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA
case "${1:-}" in
  tat-ca) MAU='^HT85-AC-' ;;
  HT85-AC-1|HT85-AC-2|HT85-AC-3|HT85-AC-4|HT85-AC-5|HT85-AC-6|HT85-AC-11) MAU="^(HT85-AC-0|$1)([/ ]|\$)" ;;
  *) echo "db.sh: cần một trong HT85-AC-1, 2, 3, 4, 5, 6, 11, hay tat-ca"; exit 2 ;;
esac
RA="$(mktemp -d "${TMPDIR:-/tmp}/ht85-db.XXXXXX")"
trap 'rm -rf "$RA"' EXIT
bash db/db-thu.sh oneinvest_suite_ht85 --chay-trong node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="$MAU" \
  pipeline/sync-cloud-bat-lai-pg.test.mjs scripts/cloud-sync-kieu.test.mjs 2>&1 | tee "$RA/ra"
MA=${PIPESTATUS[0]}
[ "$MA" -ne 0 ] && exit 1
# Ca đếm được = ca đạt trừ ca kiểm cụm; mẫu tên không khớp ca nào thì node vẫn thoát 0.
DAT=$(/usr/bin/grep -cE '^ *✔ HT85-AC-(1|2|3|4|5|6|11)[/ ]' "$RA/ra")
[ "$DAT" -ge 1 ] || { echo "db.sh: không ca nào khớp $MAU"; exit 3; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA/ra" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
echo "db.sh: $DAT ca đạt"
