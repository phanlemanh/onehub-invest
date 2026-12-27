# khung.sh — khung chung của các phép đo GT19 trên bản chép DB máy thu (source ở đầu mỗi phép, không chạy lẻ).
# Chỉ chạy ở máy phát triển: khe M5 hỏng thì lớp bọc của kit chuyển lệnh về máy thu, lúc ấy dừng ngay thay vì chép DB trên máy thu.
# Phép đo tự chạy lại chính nó trong db/db-thu.sh --chay: DB riêng của lượt, tên oneinvest_suite_gt19_<phép>_<pid>, xoá khi lệnh dừng.
#   v <việc> …                       việc của viec.mjs trên DB của lượt · man <cờ…>  dem-man.mjs
#   xep <nhãn> [tệp xep-hang-gia]    một lượt xếp hạng; nhật ký $X/<nhãn>.log; thoát khác 0 thì dừng phép đo
#   dat <lời> <lệnh…>                lệnh phải thoát 0 · do_ghim <câu> <mẫu> <lệnh…>  chiều đỏ: lệnh phải thoát 1 và in dòng khớp mẫu
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
grep -qs '^\(export \)\{0,1\}VAI=may-phat-trien' "$HOME/.config/onehub/hai-may.env" || { echo "ĐỎ: không phải máy phát triển — không chạy"; exit 2; }
P=_acceptance/gia-tot-khong-lap-can/probes; M189=db/migrations/189_ma_nhom_cung_can.sql; L189=db/migrations/lui/lui-189.sql
TEN="$(basename "$0" .sh)"
if [ -z "${GT19_TRONG:-}" ]; then
  exec env -u DATABASE_URL -u TEST_DATABASE_URL_ADMIN GT19_TRONG=1 bash db/db-thu.sh "oneinvest_suite_gt19_${TEN//-/_}" --chay bash "$P/$TEN.sh" "$@"
fi
[[ "${DATABASE_URL:-}" =~ @localhost:5433/oneinvest_suite_gt19_[a-z_]+_[0-9]+$ ]] || { echo "ĐỎ: không phải DB của lượt"; exit 2; }
X="$(mktemp -d)"; RC=0; trap 'rm -rf "$X"' EXIT; trap 'exit 130' INT TERM
dung() { echo "ĐỎ: $*"; exit 2; }
v() { node "$P/viec.mjs" "$@"; }
man() { app/node_modules/.bin/tsx --tsconfig app/tsconfig.json "$P/dem-man.mjs" "$@"; }
xep() { node "${2:-pipeline/xep-hang-gia.mjs}" > "$X/$1.log" 2>&1 || { tail -5 "$X/$1.log" | cut -c1-300; dung "lượt xếp hạng $1 thoát khác 0"; }; }
dat() { local loi="$1"; shift; "$@" || { echo "ĐỎ: $loi"; RC=1; }; }
do_ghim() { local ma ra; ra="$(mktemp "$X/do.XXXXXX")"; "${@:3}" > "$ra" 2>&1; ma=$?
  if [ $ma = 1 ] && grep -qE -- "$2" "$ra"; then echo "  chiều đỏ «${1}»: thoát 1, $(grep -E -m1 -- "$2" "$ra" | cut -c1-220)"
  else echo "ĐỎ: chiều đỏ «${1}» thoát ${ma}, không thấy «${2}»"; tail -5 "$ra" | cut -c1-300; RC=1; fi; }
ket() { [ $RC = 0 ] && echo "XANH: $1" || echo "ĐỎ: $1"; exit $RC; }
v ap "$L189" || dung "không đưa DB của lượt về lúc chưa có cột"
