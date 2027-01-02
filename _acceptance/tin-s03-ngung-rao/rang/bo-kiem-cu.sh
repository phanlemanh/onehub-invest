#!/usr/bin/env bash
# bo-kiem-cu.sh — GT22 AC-12 (E12): DB đã áp 085 và 192 thì bộ kiểm của V6, PL19 và độ trễ ngừng rao vẫn không đỏ; chỉ đúng các ca ghi dưới đây được bỏ qua.
#   bash db/db-thu.sh oneinvest_suite_gt22 --chay bash _acceptance/tin-s03-ngung-rao/rang/bo-kiem-cu.sh
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
TEN=$(sed -E 's#^.*/([a-z0-9_]+)(\?.*)?$#\1#' <<< "${DATABASE_URL:-}")
[[ "$TEN" =~ ^oneinvest_suite_ ]] || { echo "ĐỎ: chỉ chạy trên DB oneinvest_suite_*"; exit 2; }
# Ca được bỏ qua khi DB đã áp luật, đích danh. Thêm ca vào đây là đổi điều AC-12 hứa.
BO_QUA='TNR-AC-8 chưa áp: chế độ thường khớp bản nhánh chính từng chữ, --thu không ghi (kèm chiều đỏ)'
X=$(mktemp -d); CU="pipeline/scripts/.v6-goc-$$.itest.mjs"; RC=0
trap 'rm -rf "$X" "$CU"' EXIT
do_() { echo "ĐỎ: $*"; RC=1; }
bo() { (cd pipeline && node --test --test-concurrency=1 --test-reporter=tap "${@:2}") > "$X/$1.tap" 2>"$X/$1.err"; }
so() { sed -nE "s/^# $2 ([0-9]+)\$/\1/p" "$X/$1.tap" | tail -1; }
ca_do() { grep -E '^not ok ' "$X/$1.tap" | sed -E 's/^not ok [0-9]+ - //'; }
ca_bo() { grep -E '^ok .* # SKIP' "$X/$1.tap" | sed -E 's/^ok [0-9]+ - //; s/ # SKIP.*$//'; }
# $1 bộ · $2 danh sách ca được bỏ qua
xet() {
  local tong bq; tong=$(so "$1" tests); bq=$(ca_bo "$1")
  [ "${tong:-0}" -gt 0 ] || { do_ "GT22-AC-12 $1: không đọc được số ca: $(tail -3 "$X/$1.err" | cut -c1-300)"; return; }
  [ -z "$(ca_do "$1")" ] || do_ "GT22-AC-12 $1 có ca đỏ: $(ca_do "$1" | tr '\n' '|')"
  [ "$bq" = "$2" ] || do_ "GT22-AC-12 $1 bỏ qua khác danh sách: «${bq}»"
  [ "$(so "$1" pass)" = "$((tong - $(grep -c . <<< "$2")))" ] || do_ "GT22-AC-12 $1: $(so "$1" pass) ca chạy trên $tong"
  echo "  $1: $tong ca, chạy $(so "$1" pass), bỏ qua $(so "$1" skipped)"
}

# Dưới ngưỡng: DB chỉ có migration tới 084 thì ca ấy chạy thật, không ca nào bị bỏ qua.
export DBV_PG_SERVER="${DATABASE_URL%%\?*}"; DBV_PG_SERVER="${DBV_PG_SERVER%/*}"
node --input-type=module -e 'import { taoDbThu } from "./pipeline/scripts/db-thu-dbv.mjs"; await taoDbThu(process.argv[1], { hetSo: 84 });' "${TEN}_84" > "$X/tao.log" 2>&1 || do_ "không dựng được DB tới 084: $(tail -2 "$X/tao.log")"
DATABASE_URL="$DBV_PG_SERVER/${TEN}_84" bo v6-toi-084 --test-name-pattern='^TNR-AC-8 chưa áp' scripts/trang-thai-chao-ngung-rao.itest.mjs
xet v6-toi-084 ""
node --input-type=module -e 'import { xoaDbThu } from "./pipeline/scripts/db-thu-dbv.mjs"; await xoaDbThu(process.argv[1]);' "${TEN}_84" > /dev/null 2>&1

cat db/migrations/085_ngung_rao_khong_thay_lai.sql db/migrations/192_ngung_rao_chi_s03.sql | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "$TEN" -q -v ON_ERROR_STOP=1 -1 -f - || { echo "ĐỎ: không áp được 085 và 192"; exit 1; }
# PL19 và độ trễ chạy trước V6: V6 áp lại riêng 085 lên DB của lượt.
bo pl19 scripts/trang-thai-chao.itest.mjs scripts/bac-du-lieu.itest.mjs; xet pl19 ""
bo do-tre do-mot-can-nha.test.mjs; xet do-tre ""
(cd pipeline && node scripts/pl19-khong-do-them.mjs) > "$X/them.log" 2>&1 || do_ "GT22-AC-12 pl19-khong-do-them: $(tail -3 "$X/them.log")"
tail -3 "$X/them.log"
# Chiều đỏ: bộ V6 bản trước GT22 trên cùng DB phải đỏ ở ca «chưa áp 085».
git show b77b045bf:pipeline/scripts/trang-thai-chao-ngung-rao.itest.mjs > "$CU"
bo v6-goc --test-name-pattern='^TNR-AC-8 chưa áp' "scripts/$(basename "$CU")"
ca_do v6-goc | grep -qF "$BO_QUA" && echo "  chiều đỏ: V6 bản cũ đỏ ở ca chưa áp 085" || do_ "GT22-AC-12 chiều đỏ: V6 bản cũ không đỏ ở ca chưa áp 085"
bo v6 scripts/trang-thai-chao-ngung-rao.itest.mjs; xet v6 "$BO_QUA"
[ $RC = 0 ] && echo "XANH: GT22-AC-12 bộ kiểm cũ không đỏ" || echo "ĐỎ: GT22-AC-12 bộ kiểm cũ"
exit $RC
