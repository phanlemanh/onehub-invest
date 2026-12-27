#!/usr/bin/env bash
# chay-thu.sh [ô…]: chạy thử các ca chạm DB của NB2 trên M5, tối đa ba ô cùng lúc. In mã thoát, số giây và đuôi nhật ký của ô đỏ. Không phải lượt chấm.
# AC-1 tới AC-9 chạy trên cụm dùng một lần; app-cu, pipeline-cu, so-that chạy trên bản chép DB máy thu của riêng lượt.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
/usr/bin/grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
R=_acceptance/xuat-xu-nhan-lop-cho/rang
O=("$@"); [ "$#" -gt 0 ] || O=(app-cu AC-1 AC-5 pipeline-cu AC-2 AC-6 so-that AC-3 AC-7 AC-4 AC-8 AC-9 ho-so-ap)
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
mot() {
  case "$1" in
    AC-*) bash "$R/do.sh" "$1" ;;
    so-that) NB2_TEP_RUT_GON="$HOME/.local/share/onehub/nb2/xuat-xu-rut-gon.csv" NB2_BAM_RUT_GON=737ecb36609b068321f1b0dab8a857566ee9b22354fbd00c1607cfae72b995f2 bash "$R/so-that.sh" ;;
    ho-so-ap) bash "$R/ho-so-ap.sh" ;;
    app-cu) (cd app && bash ../db/db-thu.sh oneinvest_suite_nb2app --chay node --import tsx --test --test-concurrency=4 tests/labels*.test.ts tests/labels*.test.tsx tests/do-hang-ngay-labels.test.tsx \
      tests/che-ten-trong-chu-bai.test.tsx tests/khu-trung-anh.test.tsx tests/quyen-bon-vai.test.tsx tests/viewer-the-duyet.test.tsx tests/api-surface*.test.tsx) ;;
    pipeline-cu) (cd pipeline && bash ../db/db-thu.sh oneinvest_suite_nb2pl --chay node --test --test-concurrency=2 scripts/tap-nhan-hai-khu.itest.mjs scripts/do-hang-ngay.test.mjs scripts/label-ghep.test.mjs scripts/eval-classify-ghep.test.mjs) ;;
    *) echo "ô lạ: $1"; return 2 ;;
  esac
}
o() { local t0=$SECONDS; mot "$1" >"$L/$1" 2>&1 </dev/null; echo "$? $((SECONDS - t0))" >"$L/$1.ma"; }
for x in "${O[@]}"; do
  while [ "$(jobs -rp | wc -l)" -ge 3 ]; do sleep 1; done
  o "$x" &
done; wait
r=0
for x in "${O[@]}"; do
  read -r ma s <"$L/$x.ma"; echo "== $x: mã $ma, $s s"
  if [ "$ma" = 0 ]; then /usr/bin/grep -E "^ *(ok [0-9]+ - NB2|# (pass|fail|skipped)|ℹ (pass|fail|skipped))|thẻ|ĐẠT" "$L/$x" | cut -c1-200 | head -14
  else r=1; /usr/bin/grep -nE "^ *not ok|^✖|ĐỎ" "$L/$x" | cut -c1-200 | head -20; tail -60 "$L/$x" | cut -c1-400; fi
done
exit $r
