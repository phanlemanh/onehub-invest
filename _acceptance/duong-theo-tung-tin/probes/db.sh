#!/usr/bin/env bash
# db.sh <PL22-AC-1|PL22-AC-2|bo-ghi> [--nhap] — PL22: các ca chạm DB trong cụm PostGIS dùng một lần dựng từ migration. Không chạm DB máy thu,
# không gọi cloud. bo-ghi là bộ thử riêng của bộ ghi phần đổi và lệnh lượt nhanh. --nhap: cây đối chứng chưa cần có HT85, HT98.
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay bị bỏ qua · 2 gõ sai · 3 không dựng được cây đối chứng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_)'); do unset "$B"; done
SAU="mo-moi nhap-vao noi-hai-tin doi-gia tin-nghi khong-thanh-tin"
case "${1:-}" in
  PL22-AC-1) TEP=(pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs)
    CA="gom-tat gom-bat do-bo-sot do-ham-chung"; for G in tat bat; do for C in $SAU; do CA="$CA gom-$G/$C"; done; done ;;
  PL22-AC-2) TEP=(pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs)
    CA="doi-dau-vao the-nhom ten-xa cong-tac-gom ban-luat nhan-doc-gop do-ten-xa" ;;
  bo-ghi) TEP=(pipeline/scripts/ghi-phan-doi-db.test.mjs pipeline/scripts/write-offers.test.mjs pipeline/tests/lan-nhanh-s03.itest.mjs); CA="" ;;
  *) echo "db.sh: cần PL22-AC-1, PL22-AC-2 hay bo-ghi"; exit 2 ;;
esac
RA="$(mktemp -d "${TMPDIR:-/tmp}/pl22-db.XXXXXX")"
trap 'rm -rf "$RA"' EXIT
MAU=()
if [ -n "$CA" ]; then
  bash _acceptance/duong-theo-tung-tin/probes/cay-doi-chung.sh "$RA/cu" ${2:+"$2"} > "$RA/sha" || exit 3
  echo "db.sh: bên đối chứng $(tail -1 "$RA/sha")"
  export PL22_CAY_CU="$RA/cu"
  MAU=(--test-name-pattern="^$1/")
fi
bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong node --test --test-concurrency=1 --test-reporter=spec ${MAU[@]+"${MAU[@]}"} "${TEP[@]}" 2>&1 | tee "$RA/ra"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA/ra" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "db.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA/ra" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
/usr/bin/grep -qE '^ℹ pass [1-9]' "$RA/ra" || { echo "db.sh: không ca nào chạy"; exit 1; }
echo "db.sh: đạt"
