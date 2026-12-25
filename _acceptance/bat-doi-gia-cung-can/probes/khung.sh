# khung.sh — khung chung của các phép đo GT17 (source, không chạy lẻ). DB thử oneinvest_gt6_* dựng bằng khung của GT6; chạy ở khe M5 hoặc dưới khoá s4.
#   cay_ma <biến> <sha|HEAD>            cây mã riêng ở thư mục tạm; HEAD kèm tệp pipeline/ đang sửa và hồ sơ GT17 dựng «signed-off» trong cây ấy (hồ sơ thật không đổi)
#   db_moi <tên> · nhan_db <từ> <tới>   dựng DB thử từ bản chép · nhân một DB thử; mọi DB có tên trong $DBS được xoá ở trap EXIT
#   bat <db> <cây> <hai-tang|doi-gia> <bat|tat>    gọi lệnh công tắc thật; thoát khác 0 thì dừng phép đo
#   nap <db> <cây> <nhãn>               một lượt nạp S03 rồi chụp ra $X/<nhãn>.json
#   chuoi <db> <cây> <nhãn>             lượt nạp kèm ba bước sau nạp của zalo-import-daily.sh (phường theo dự án, bait gap, hạng giá) rồi chụp
#   cong <db> <nhãn>                    số tin S03 hiện trên cổng Invest · dem_sau_ap <db> <giờ bật đổi giá, ISO>  ba phép đếm độc lập sau chặng hai
#   chup_noi <db> <nhãn> · treo <db> <nhãn>        ảnh chụp cho phép đường nối của GT6 (cần 176) · 0 offer_id mất đường nối
#   so <câu> <a> <b> <cờ…>              phép so phải đạt (so_tho: bản trần cho do_ghim) · khong_qua_tran <nhãn> · do_ghim <câu> <mẫu> <lệnh…>  chiều đỏ: lệnh phải thoát 1 và in dòng khớp mẫu
set -uo pipefail
. _acceptance/doi-gia-cung-can/probes/dung-thu.sh
. _acceptance/doi-gia-cung-can/probes/cay-rieng.sh
export GT6_CHU_PID=$$ MOC="${MOC:-$(date -u +%Y-%m-%dT%H:%M:%SZ)}"
P17=_acceptance/bat-doi-gia-cung-can/probes; M176=db/migrations/176_doi_gia_cung_can.sql; L176=db/migrations/lui/176_doi_gia_cung_can.sql
CU=1c389fe40; PR842=49cb0508f; LOI="loai,gia,gia_m2,dt,tin_cay"; BA="khu=10,du_an=10,pn=10"
X="$(mktemp -d)"; X="$(cd "$X" && pwd -P)"; RC=0; DBS=(); CAYS=()
giet_cay() { local c; for c in $(pgrep -P "$1" 2>/dev/null); do giet_cay "$c"; done; kill -TERM "$1" 2>/dev/null; }
don17() { local j d w; for j in $(jobs -p); do giet_cay "$j"; done; wait 2>/dev/null
  for d in ${DBS[@]+"${DBS[@]}"}; do node $GT6_DB xoa --cho 300 "$d" >/dev/null || true; done; for w in ${CAYS[@]+"${CAYS[@]}"}; do cay_rieng_go "$w"; done; rm -rf "$X"; }
trap don17 EXIT; trap 'exit 130' INT TERM
dung() { echo "ĐỎ: $*"; exit 2; }
v() { DATABASE_URL="$(U "$1")" node $P17/viec.mjs "${@:2}"; }
g6() { DATABASE_URL="$(U "$1")" node $GT6_DB "${@:2}"; }
ap() { g6 "$1" ap "$2" || dung "không áp được $2"; }
cay_ma() { local cay_ra="" # không đặt tên d hay goc: cay_rieng có biến cục bộ trùng tên, printf -v sẽ ghi vào biến của nó
  if [ "$2" = HEAD ]; then cay_rieng cay_ra || exit 2; mkdir -p "$cay_ra/_acceptance/bat-doi-gia-cung-can"; printf -- '---\nstatus: signed-off\n---\n' > "$cay_ra/_acceptance/bat-doi-gia-cung-can/contract.md"
  else cay_ra="$(mktemp -d)/cay"; git worktree add --detach "$cay_ra" "$2" >/dev/null 2>&1 || dung "không dựng được cây $2"; ln -s "$(readlink pipeline/node_modules 2>/dev/null || echo "$ROOT/pipeline/node_modules")" "$cay_ra/pipeline/node_modules"; fi
  [ -d "$cay_ra/pipeline" ] || dung "cây $2 không có pipeline/"
  CAYS+=("$cay_ra"); printf -v "$1" '%s' "$cay_ra"; }
db_moi() { DBS+=("$1"); dung_thu "$1" || dung "không chép được DB thử $1"; }
nhan_db() { DBS+=("$2"); node $GT6_DB nhan "$1" "$2" || dung "không nhân được $1"; phan_tich "$2" || dung "ANALYZE $2"; }
bat() { DATABASE_URL="$(U "$1")" node "$2/pipeline/cong-tac-gom-tin.mjs" "$3" "$4" --ly-do "phép đo GT17" > "$X/bat-$1.log" 2>&1 || { cut -c1-300 "$X/bat-$1.log"; dung "lệnh $3 $4 không ghi"; }; echo "  $(tail -1 "$X/bat-$1.log")"; }
chup() { DATABASE_URL="$(U "$1")" node $P17/so-tin.mjs chup "$X/$2.json" "$2" || dung "không chụp được $2"; }
nap() { echo "== $3 ($(date +%H:%M:%S))"; chay_tz "$1" "$2/pipeline/transform-zalo.mjs" "$X/$3.log" || dung "lượt nạp $3 lỗi"; grep -E "không do cong-tac|dọn vết" "$X/$3.log" | cut -c1-200; [ "${4:-}" = khong-chup ] || chup "$1" "$3"; }
chuoi() { local b; nap "$1" "$2" "$3" khong-chup
  for b in "scripts/phuong-tu-du-an.mjs --ghi --noi-tiep" refresh-bait-gap.mjs xep-hang-gia.mjs; do
    # shellcheck disable=SC2086 # tham số của bước tách theo khoảng trắng
    DATABASE_URL="$(U "$1")" node "$2/pipeline/"$b > "$X/$3-buoc.log" 2>&1 || { tail -4 "$X/$3-buoc.log" | cut -c1-200; dung "bước $b của $3 lỗi"; }; done; chup "$1" "$3"; }
chup_noi() { g6 "$1" chup "$X/$2-noi.json" >/dev/null || dung "không chụp được đường nối $2"; }
treo() { g6 "$1" treo "$X/$2-noi.json" || RC=1; }
so() { echo "-- $1"; node $P17/so-tin.mjs so "$X/$2.json" "$X/$3.json" "${@:4}" || RC=1; }
do_ghim() { local ma ra; ra="$(mktemp "$X/do.XXXXXX")"; "${@:3}" > "$ra" 2>&1; ma=$?
  if [ $ma = 1 ] && grep -qE -- "$2" "$ra"; then echo "  chiều đỏ «${1}»: thoát 1, $(grep -E -m1 -- "$2" "$ra" | cut -c1-220)"
  else echo "ĐỎ: chiều đỏ «${1}» thoát ${ma}, không thấy «${2}»"; tail -5 "$ra" | cut -c1-300; RC=1; fi; }
so_tho() { node $P17/so-tin.mjs so "$X/$1.json" "$X/$2.json" "${@:3}"; }
khong_qua_tran() {
  node -e 'const n=JSON.parse(require("fs").readFileSync(process.argv[1])).tin.filter(([,t])=>Number(t.gia_m2)>1e9).map(([,t])=>t.offer_id);
    if(n.length){console.log(`ĐỎ: ${n.length} tin quá 1 tỷ/m²: ${n.slice(0,5).join(", ")}`);process.exit(1)}
    console.log("  đạt: 0 tin quá 1 tỷ/m²")' "$X/$1.json" || RC=1; }
cong() { DATABASE_URL="$(U "$1")" app/node_modules/.bin/tsx --tsconfig app/tsconfig.json $P17/dem-cong.ts "$2" | sed 's/^/  /' || { echo "ĐỎ: đếm cổng Invest lỗi ở $2"; RC=1; }; }
dem_sau_ap() { cong "$1" "chặng hai"; g6 "$1" dem-cap --kiem || RC=1; g6 "$1" kiem-lich-su --tu "$2" || RC=1; }
ket() { [ $RC = 0 ] && echo "XANH: $1" || echo "ĐỎ: $1"; exit $RC; }
