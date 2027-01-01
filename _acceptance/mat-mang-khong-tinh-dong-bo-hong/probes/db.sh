#!/usr/bin/env bash
# db.sh — HT115: chạy các ca chạm DB của một tiêu chí trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong), không chạm DB máy thu, không gọi cloud.
#   bash _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/db.sh HT115-AC-3      (1, 3, 4, 5, 6, 7)
#   bash _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/db.sh tat-ca          mọi ca HT115 chạm DB
#   bash _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/db.sh da-ky           mười tệp test đã ký (E9c); riêng tệp của NG5 chạy trên DB của riêng lượt (--chay)
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA \
  CLOUD_SYNC_HONG_N CLOUD_SYNC_HONG_PHUT CLOUD_SYNC_LOG
CA_1="nhat-ky-that qua-han chieu-do"
CA_3="catalog-tu-choi catalog-het-gio catalog-chung-chi catalog-cat-giua gate-tu-choi gate-het-gio gate-chung-chi gate-cat-giua muoi-bon-luot co-san loi-khac giet giet-roi-dut xoa-tay chieu-do"
CA_4="mot-lan hai-lan cau-cuoi hong-mai cham 502-keo-dai khong-loi chieu-do"
CA_5="thay-ngay lan-hai cau-sau-500 cau-sau-treo cau-sau-57014 cot-cam-roi-dut dong-may-thu-roi-dut truoc-gui-cot-cam-roi-dut truoc-gui-dong-may-thu-roi-dut 42501 luot-tron chieu-do-ham-cu chieu-do-nua"
CA_6="dut 500 treo 57014 con-ly-do-khac thuoc vi-pham-luot-ke chieu-do"
CA_7="mot-lan het-luot vi-pham bo-doc chieu-do"
RA="$(mktemp -d "${TMPDIR:-/tmp}/ht115-db.XXXXXX")"
trap 'rm -rf "$RA"' EXIT
case "${1:-}" in
  da-ky)
    # Hai cụm khác nhau nên chạy ba lần gọi; đầu ra gộp đưa cho da-ky.mjs so với commit mốc.
    MA=0
    bash db/db-thu.sh oneinvest_suite_ht115 --chay-trong node --test --test-concurrency=1 --test-reporter=spec \
      pipeline/sync-cloud-swap-pg.test.mjs pipeline/sync-cloud-tang-dan-pg.test.mjs pipeline/sync-cloud-bat-lai-pg.test.mjs pipeline/sync-cloud-rieng-pg.test.mjs 2>&1 | tee "$RA/a"
    [ "${PIPESTATUS[0]}" -eq 0 ] || MA=1
    bash db/db-thu.sh oneinvest_suite_ht115n --chay node --test --test-concurrency=1 --test-reporter=spec pipeline/sync-cloud-danh-ba-nguoi.test.mjs 2>&1 | tee "$RA/b"
    [ "${PIPESTATUS[0]}" -eq 0 ] || MA=1
    node --test --test-concurrency=1 --test-reporter=spec pipeline/sync-cloud.test.mjs scripts/cloud-sync-hong.test.mjs scripts/do-nhip-cloud-sync.test.mjs \
      scripts/thuoc-dang-den-invest.test.mjs scripts/cloud-sync-nhip.test.mjs 2>&1 | tee "$RA/c"
    [ "${PIPESTATUS[0]}" -eq 0 ] || MA=1
    node _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/da-ky.mjs "$RA/a" "$RA/b" "$RA/c" || MA=1
    exit "$MA" ;;
  tat-ca) DS="1 3 4 5 6 7"; MAU='^HT115-AC-' ;;
  HT115-AC-1|HT115-AC-3|HT115-AC-4|HT115-AC-5|HT115-AC-6|HT115-AC-7) DS="${1#HT115-AC-}"; MAU="^(HT115-AC-0|$1)([/ ]|\$)" ;;
  *) echo "db.sh: cần một trong HT115-AC-1, 3, 4, 5, 6, 7, tat-ca hay da-ky"; exit 2 ;;
esac
bash db/db-thu.sh oneinvest_suite_ht115 --chay-trong node --test --test-concurrency=1 --test-reporter=spec --test-name-pattern="$MAU" pipeline/sync-cloud-khong-toi-pg.test.mjs 2>&1 | tee "$RA/ra"
MA=${PIPESTATUS[0]}
# Từng ca phải có mặt và đạt: thiếu ca (bị xoá, đổi tên) thì đỏ, nêu tên. Mẫu tên không khớp ca nào thì node vẫn thoát 0.
THIEU=""
SO=0
for N in $DS; do
  V="CA_$N"
  for C in ${!V}; do
    SO=$((SO + 1))
    /usr/bin/grep -qE "^ *✔ HT115-AC-$N/$C:" "$RA/ra" || THIEU="$THIEU HT115-AC-$N/$C"
  done
done
[ -z "$THIEU" ] || { echo "db.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
[ "$MA" -eq 0 ] || { echo "db.sh: bộ chạy thoát $MA"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA/ra" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
echo "db.sh: $SO ca đạt"
