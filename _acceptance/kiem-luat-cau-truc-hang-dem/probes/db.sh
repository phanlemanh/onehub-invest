#!/usr/bin/env bash
# db.sh — LC3: chạy các ca chạm DB của một tiêu chí trong cụm PostGIS dùng một lần (db/db-thu.sh --chay-trong), không chạm DB máy thu, không gọi cloud.
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh LC3-AC-2      (2, 3, 5, 6, 8, 9)
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/db.sh tat-ca
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
CA_2="sach l1 l2 l3-goc l3-phan-khu l4 l5 l6 l7-sai-loai l7-nghi l7-lech l8 chong-l1-l7 chong-l2-l3 chieu-do"
CA_3="l1-nut-nghi l5-nut-nghi l5-khac-du-an l2-mot-tu l2-chung-chu l2-du-an-con l3-giua-ten l3-cum l3-loai-hang l4-chan-de l4-chua-khai l6-khong-phan-khu l6-da-gop l7-da-rut l7-tin-go l7-xung-dot l7-du-an-con l8-da-qua-the gioi-han-du-an-con chieu-do"
CA_5="mot-lan-mot-ngay ghi-lai hai-luot hom-sau thu ngay-viet-nam"
CA_6="thieu-bang s16-rong khong-khai lan-moi-khong-khai phan-khu-rong phan-khu-rong-mot-nguon toa-rong-s09 toa-rong-s16 cay-rong khong-phat-bieu cau-loi mot-cau-qua-gio hai-cau-qua-gio ca-tam-qua-gio khoa-bang tap-cu-giu chieu-do chuoi ba-lan"
CA_8="ten-nguon ma-sdt quet hai-noi bang-chung q1"
CA_9="bam chi-doc chieu-do don"
case "${1:-}" in
  tat-ca) DS="2 3 5 6 8 9"; MAU='^LC3-AC-' ;;
  LC3-AC-2|LC3-AC-3|LC3-AC-5|LC3-AC-6|LC3-AC-8|LC3-AC-9) DS="${1#LC3-AC-}"; MAU="^$1/" ;;
  *) echo "db.sh: cần một trong LC3-AC-2, 3, 5, 6, 8, 9 hay tat-ca"; exit 2 ;;
esac
RA="$(mktemp "${TMPDIR:-/tmp}/lc3-db.XXXXXX")"
trap 'rm -f "$RA"' EXIT
bash db/db-thu.sh oneinvest_suite_lc3 --chay-trong node --test --test-reporter=spec --test-name-pattern="$MAU" pipeline/tests/luat-danh-ba.itest.mjs 2>&1 | tee "$RA"
MA=${PIPESTATUS[0]}
# Từng ca phải có mặt và đạt: mẫu tên không khớp ca nào thì node vẫn thoát 0.
THIEU=""; SO=0
for N in $DS; do
  V="CA_$N"
  for C in ${!V}; do
    SO=$((SO + 1))
    /usr/bin/grep -qE "^ *✔ LC3-AC-$N/$C:" "$RA" || THIEU="$THIEU LC3-AC-$N/$C"
  done
done
[ -z "$THIEU" ] || { echo "db.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
[ "$MA" -eq 0 ] || { echo "db.sh: bộ chạy thoát $MA"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA" || { echo "db.sh: có ca bị bỏ qua"; exit 1; }
echo "db.sh: $SO ca đạt"
