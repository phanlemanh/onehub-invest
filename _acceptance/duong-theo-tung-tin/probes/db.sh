#!/usr/bin/env bash
# db.sh <PL22-AC-1|PL22-AC-2|PL22-AC-4|PL22-AC-5|PL22-AC-6|PL22-AC-8|bo-ghi> [--nhap] — PL22: các ca chạm DB trong cụm PostGIS dùng một lần dựng từ migration. Không chạm DB máy thu,
# không gọi cloud. bo-ghi là bộ thử riêng của bộ ghi phần đổi và lệnh lượt nhanh. --nhap: cây đối chứng chưa cần có HT85, HT98.
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay bị bỏ qua · 2 gõ sai · 3 không dựng được cây đối chứng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
for B in $(compgen -e | /usr/bin/grep -E '^(SUPABASE_|SYNC_|CLOUD_)'); do unset "$B"; done
CAY=1
SAU="mo-moi nhap-vao noi-hai-tin doi-gia tin-nghi khong-thanh-tin"
case "${1:-}" in
  PL22-AC-1) TEP=(pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs)
    CA="gom-tat gom-bat do-bo-sot do-ham-chung"; for G in tat bat; do for C in $SAU; do CA="$CA gom-$G/$C"; done; done ;;
  PL22-AC-2) TEP=(pipeline/tests/lan-nhanh-s03-hai-cay.itest.mjs)
    CA="doi-dau-vao the-nhom ten-xa cong-tac-gom ban-luat nhan-doc-gop do-ten-xa" ;;
  PL22-AC-4) TEP=(pipeline/sync-cloud-rieng-pg.test.mjs); CAY=0
    CA="moi doi-gia nghi bi-nhap khong-doi chi-co-dai khu-vuc-chua-co khu-vuc-chua-co-tin-cu toa-chua-co" ;;
  PL22-AC-5) TEP=(pipeline/sync-cloud-rieng-pg.test.mjs); CAY=0
    CA="ten-nguon tin-anh cot-cam mat-nua ban-pha tinh rut-100 rut-101 mat-40-phan-tram-ba-luot" ;;
  PL22-AC-6) TEP=(pipeline/sync-cloud-rieng-pg.test.mjs); CAY=0
    CA="thuong-truoc-tang-dan thuong-truoc-tron rieng-truoc-tang-dan rieng-truoc-tron cho-qua-han dut loi-hoan-doi ghi-so-hong soat-sau-ghi nhuong-roi-khong-bai-moi khong-dung-co thieu-khoa-cloud lenh-day giet treo" ;;
  PL22-AC-8) TEP=(scripts/s03-lan-nhanh-job.test.mjs scripts/canh-bao-job.test.mjs pipeline/tests/lan-nhanh-s03.itest.mjs pipeline/sync-cloud-rieng-pg.test.mjs); CAY=0
    CA="chuoi-buoc cong-tac doi-soat doi-soat-canh-bao bat-tat" ;;
  bo-ghi) TEP=(pipeline/scripts/ghi-phan-doi-db.test.mjs pipeline/scripts/write-offers.test.mjs pipeline/tests/lan-nhanh-s03.itest.mjs); CA="" ;;
  *) echo "db.sh: cần PL22-AC-1, 2, 4, 5, 6, 8 hay bo-ghi"; exit 2 ;;
esac
RA="$(mktemp -d "${TMPDIR:-/tmp}/pl22-db.XXXXXX")"
trap 'rm -rf "$RA"' EXIT
MAU=()
# Ca đồng bộ dùng khoá và tiến trình con: ca treo phải tự đỏ, không giữ khe.
HAN=""; [ "$CAY" -eq 1 ] || HAN="--test-timeout=120000"
[ -z "$CA" ] || MAU=(--test-name-pattern="^$1/")
if [ -n "$CA" ] && [ "$CAY" -eq 1 ]; then
  bash _acceptance/duong-theo-tung-tin/probes/cay-doi-chung.sh "$RA/cu" ${2:+"$2"} > "$RA/sha" || exit 3
  echo "db.sh: bên đối chứng $(tail -1 "$RA/sha")"
  export PL22_CAY_CU="$RA/cu"
fi
bash db/db-thu.sh oneinvest_suite_pl22 --chay-trong node --test --test-concurrency=1 ${HAN:+"$HAN"} --test-reporter=spec ${MAU[@]+"${MAU[@]}"} "${TEP[@]}" 2>&1 | tee "$RA/ra"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA/ra" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "db.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA/ra" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
/usr/bin/grep -qE '^ℹ pass [1-9]' "$RA/ra" || { echo "db.sh: không ca nào chạy"; exit 1; }
echo "db.sh: đạt"
