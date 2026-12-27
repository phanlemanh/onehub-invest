#!/usr/bin/env bash
# chay-thu.sh [ô…]: chạy thử các ca chạm DB của NB2 trên M5, tối đa ba ô cùng lúc. Ô nào xong in ngay mã thoát, số giây, đuôi nhật ký nếu đỏ. Không phải lượt chấm.
# Có nb2-tam-rut-gon.csv ở gốc cây thì chép vào chỗ E9, E11 đọc, và xoá cả hai bản khi xong hay khi bị dừng.
# Cho lượt chấm: «dat-tep» đặt tệp ấy trước lượt rồi để lại, «don-tep» xoá sau lượt.
# AC-1 tới AC-9 chạy trên cụm dùng một lần; app-cu, pipeline-cu, so-that chạy trên bản chép DB máy thu của riêng lượt.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
/usr/bin/grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
R=_acceptance/xuat-xu-nhan-lop-cho/rang
O=("$@"); [ "$#" -gt 0 ] || O=(app-cu AC-1 AC-5 pipeline-cu pl35 AC-2 AC-6 so-that AC-3 AC-7 AC-4 AC-8 AC-9 ho-so-ap)
TAM=nb2-tam-rut-gon.csv; KHO_TAM="$HOME/.local/share/onehub/nb2"; da_chep=0
xoa_tep() { rm -f "$TAM" "$KHO_TAM/xuat-xu-rut-gon.csv"; rmdir "$KHO_TAM" 2>/dev/null; }
case "${1:-}" in
  dat-tep) mkdir -p "$KHO_TAM" && mv "$TAM" "$KHO_TAM/xuat-xu-rut-gon.csv" && echo "đã đặt tệp rút gọn"; exit ;;
  don-tep) xoa_tep; [ ! -e "$TAM" ] && [ ! -e "$KHO_TAM/xuat-xu-rut-gon.csv" ] && echo "đã xoá tệp rút gọn"; exit ;;
esac
L=$(mktemp -d)
don() { rm -rf "$L"; [ "$da_chep" = 0 ] || xoa_tep; }
trap don EXIT; trap 'exit 143' TERM INT
if [ -f "$TAM" ]; then da_chep=1; mkdir -p "$KHO_TAM" && cp "$TAM" "$KHO_TAM/xuat-xu-rut-gon.csv" || exit 2; fi
# Chỉ khởi khi tải một phút của máy chấm dưới 9; chờ tối đa 3 phút.
tai() { LC_ALL=C sysctl -n vm.loadavg | awk '{print $2}'; }
nong() { awk -v x="$(tai)" 'BEGIN { exit !(x == "" || x >= 9) }'; }
for _ in $(seq 36); do nong || break; sleep 5; done
echo "tải M5: $(tai)"; if nong; then echo "dừng: tải còn từ 9 trở lên sau 3 phút"; exit 4; fi
# Hai ca này mất 49–60 và 9–11 phút trên main; lượt chấm chạy chúng trong suite pipeline.
DAI="^DO1-AC-6 chuyển bậc|^DO1-AC-9 detail"
mot() {
  case "$1" in
    AC-*) bash "$R/do.sh" "$1" ;;
    so-that) NB2_TEP_RUT_GON="$HOME/.local/share/onehub/nb2/xuat-xu-rut-gon.csv" NB2_BAM_RUT_GON=737ecb36609b068321f1b0dab8a857566ee9b22354fbd00c1607cfae72b995f2 bash "$R/so-that.sh" ;;
    ho-so-ap) bash "$R/ho-so-ap.sh" ;;
    app-cu) (cd app && bash ../db/db-thu.sh oneinvest_suite_nb2app --chay node --import tsx --test --test-concurrency=4 tests/labels*.test.ts tests/labels*.test.tsx tests/do-hang-ngay-labels.test.tsx \
      tests/che-ten-trong-chu-bai.test.tsx tests/khu-trung-anh.test.tsx tests/quyen-bon-vai.test.tsx tests/viewer-the-duyet.test.tsx tests/api-surface*.test.tsx) ;;
    pipeline-cu) (cd pipeline && bash ../db/db-thu.sh oneinvest_suite_nb2pl --chay node --test --test-concurrency=2 --test-skip-pattern="$DAI" scripts/do-hang-ngay.test.mjs scripts/label-ghep.test.mjs scripts/eval-classify-ghep.test.mjs) ;;
    pl35) (cd app && bash ../db/db-thu.sh oneinvest_suite_nb2pl35 --chay node --import tsx --test --test-concurrency=1 ../pipeline/scripts/tap-nhan-hai-khu.itest.mjs) ;;
    *) echo "ô lạ: $1"; return 2 ;;
  esac
}
in_ra() {
  read -r ma s <"$L/$1.ma"; echo "== $1: mã $ma, $s s"
  if [ "$ma" = 0 ]; then /usr/bin/grep -E "^ *(ok [0-9]+ - NB2|# (pass|fail|skipped)|ℹ (pass|fail|skipped))|thẻ|ĐẠT" "$L/$1" | cut -c1-200 | head -14
  else /usr/bin/grep -nE "^ *not ok|^✖|ĐỎ" "$L/$1" | cut -c1-200 | head -20; tail -60 "$L/$1" | cut -c1-400; fi
}
o() { local t0=$SECONDS; mot "$1" >"$L/$1" 2>&1 </dev/null; echo "$? $((SECONDS - t0))" >"$L/$1.ma"; in_ra "$1" >"$L/$1.ra"; cat "$L/$1.ra"; }
for x in "${O[@]}"; do
  while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 1; done
  o "$x" &
done; wait
case " ${O[*]} " in *" pipeline-cu "*) echo "CHƯA THỬ: DO1-AC-6 chuyển bậc trên DB, DO1-AC-9 detail (bỏ khỏi lượt thử vì dài, lượt chấm chạy đủ)" ;; esac
r=0; for x in "${O[@]}"; do [ "$(cut -d' ' -f1 "$L/$x.ma")" = 0 ] || r=1; done
exit $r
