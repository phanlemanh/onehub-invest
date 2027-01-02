# khung.sh — khung chung của các phép đo GT21 trên bản chép DB máy thu (source ở đầu mỗi phép). Dùng lại may.sh, viec.mjs, kiem-nhom.mjs của GT19.
# Chỉ chạy ở máy phát triển; phép tự chạy lại trong db/db-thu.sh --chay: DB riêng của lượt, tên oneinvest_suite_gt19_thue_<phép>_<pid>, xoá khi lệnh dừng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
. _acceptance/gia-tot-khong-lap-can/probes/may.sh; may_duoc_chay || exit 2
P19=_acceptance/gia-tot-khong-lap-can/probes; P=_acceptance/gom-tin-thue-cung-can/probes; TEN="$(basename "$0" .sh)"
if [ -z "${GT21_TRONG:-}" ]; then
  exec env -u DATABASE_URL -u TEST_DATABASE_URL_ADMIN GT21_TRONG=1 bash db/db-thu.sh "oneinvest_suite_gt19_thue_$(echo "$TEN" | tr -cd a-z)" --chay bash "$P/$TEN.sh" "$@"
fi
[[ "${DATABASE_URL:-}" =~ @localhost:5433/oneinvest_suite_gt19_thue_[a-z]+_[0-9]+$ ]] || { echo "ĐỎ: không phải DB của lượt"; exit 2; }
X="$(mktemp -d)"; RC=0; trap 'rm -rf "$X"' EXIT; trap 'exit 130' INT TERM
dung() { echo "ĐỎ: $*"; exit 2; }
v() { node "$P19/viec.mjs" "$@"; }
t() { node "$P/viec-thue.mjs" "$@"; }
dem() { app/node_modules/.bin/tsx --tsconfig app/tsconfig.json "$P/dem-dong.mjs" "$@"; }
lap() { node "$P/kiem-lap.mjs" "$@"; }
xep() { node "${2:-pipeline/xep-hang-gia.mjs}" > "$X/$1.log" 2>&1 || { tail -5 "$X/$1.log" | cut -c1-300; dung "lượt xếp hạng $1 thoát khác 0"; }; [ -n "${CHO_CANH_BAO:-}" ] || ! grep "CẢNH BÁO" "$X/$1.log" | cut -c1-300 || dung "lượt xếp hạng $1 có phần gom hỏng"; }
dat() { local loi="$1"; shift; "$@" || { echo "ĐỎ: $loi"; RC=1; }; }
do_ghim() { local ma ra; ra="$(mktemp "$X/do.XXXXXX")"; "${@:3}" > "$ra" 2>&1; ma=$?
  if [ $ma = 1 ] && grep -qE -- "$2" "$ra"; then echo "  chiều đỏ «${1}»: thoát 1, $(grep -E -m1 -- "$2" "$ra" | cut -c1-220)"
  else echo "ĐỎ: chiều đỏ «${1}» thoát ${ma}, không thấy «${2}»"; tail -5 "$ra" | cut -c1-300; RC=1; fi; }
# Mã pipeline ngay trước GT21, đặt ở $X/goc: cha của commit thêm tệp test luật thuê (đúng cả trước lẫn sau khi gộp).
ma_goc() { local them; them=$(git log --diff-filter=A --format=%H -- pipeline/scripts/nhom-cung-can-thue.test.mjs | tail -1); GOC=$(git rev-parse "$them^") || dung "không tìm được mã trước GT21"
  mkdir "$X/goc"; git archive "$GOC" pipeline db/migrations | tar -x -C "$X/goc" || dung "không lấy được mã gốc"; ln -s "$PWD/pipeline/node_modules" "$X/goc/pipeline/node_modules"
  ! grep -q rent_lt "$X/goc/pipeline/lib/doc-tin-cung-can.mjs" || dung "mã gốc đã gom tin thuê"; echo "  mã gốc: $GOC"; }
ket() { [ $RC = 0 ] && echo "XANH: $1" || echo "ĐỎ: $1"; exit $RC; }
v ap db/migrations/189_ma_nhom_cung_can.sql || dung "không áp được 189"
