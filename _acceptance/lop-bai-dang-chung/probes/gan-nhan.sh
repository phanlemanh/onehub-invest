#!/usr/bin/env bash
# gan-nhan.sh — E7 (AC-6): màn gắn nhãn đọc lớp lần đăng. Trên DB thử chép theo GT2_NGUON:
#   lát mới → label-ghep → mọi ghép mang luat lan-dang@1 + cach, cụm bằng lớp;
#   chạy lại không --lam-lai → ghi 0, cột ghep không đổi; lát cũ (khuôn trước GT2) không --lam-lai → cột không đổi;
#   đối chứng: --lam-lai → ghi > 0. Chiều đỏ: bản tạm ép giu = false → lát cũ bị ghi lại, ghim item_id.
#   Vòng 5: kiem-lop so cach của thẻ với cach của lần đăng; chiều đỏ: bản tạm ghi album cho lần đăng suy-ra → lệch, ghim item_id.
# Chạm DB: chỉ chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
. $P/dung-thu.sh; . $P/ban-tam.sh
DB=oneinvest_gt2_gn
W=$(mktemp -d "${TMPDIR:-/tmp}/gt2-gn.XXXXXX"); DOT=$(ban_tam HEAD) || exit 1
trap 'rm -rf "$W" "$DOT"; xoa_thu $DB' EXIT
dung_thu $DB || exit 1
export DATABASE_URL; DATABASE_URL=$(url_thu $DB)
G="node $P/gan-nhan.mjs"
ghi_cua() { sed -n 's/.* · ghi \([0-9]*\).*/\1/p' <<<"$1" | head -1; }
$G dung || exit 1
o=$(node pipeline/label-ghep.mjs --lat gt2-moi) || { echo "ĐỎ: label-ghep lát mới lỗi"; exit 1; }; echo "  lần 1: ghi $(ghi_cua "$o")"
$G kiem-lop gt2-moi || { echo "ĐỎ: lát mới lệch lớp hay thiếu luat/cach"; exit 1; }
$G bam gt2-moi "$W/moi.json"; $G bam gt2-cu "$W/cu.json"
o=$(node pipeline/label-ghep.mjs --lat gt2-moi) || exit 1; n=$(ghi_cua "$o"); echo "  lần 2 không --lam-lai: ghi $n"
[ "$n" = 0 ] || { echo "ĐỎ: lát đã ghép bị ghi lại $n dòng"; exit 1; }
$G so gt2-moi "$W/moi.json" || { echo "ĐỎ"; exit 1; }
node pipeline/label-ghep.mjs --lat gt2-cu >/dev/null || exit 1
$G so gt2-cu "$W/cu.json" || { echo "ĐỎ: lát cũ bị ghi lại khi không --lam-lai"; exit 1; }
o=$(node pipeline/label-ghep.mjs --lat gt2-moi --lam-lai) || exit 1; n=$(ghi_cua "$o"); echo "  đối chứng --lam-lai: ghi $n"
[ "${n:-0}" -gt 0 ] || { echo "ĐỎ: --lam-lai không ghi gì — phép đo không phân biệt"; exit 1; }
echo "== chiều đỏ: ép giu = false"
sed -i '' 's/const giu = daCo \&\& !lamLai;/const giu = false;/' "$DOT/pipeline/label-ghep.mjs"
grep -q 'const giu = false;' "$DOT/pipeline/label-ghep.mjs" || { echo "ĐỎ: không cấy được đột biến"; exit 1; }
node "$DOT/pipeline/label-ghep.mjs" --lat gt2-cu >/dev/null || exit 1
# Vòng 3 (REJECT: chiều đỏ nhận mọi mã khác 0): đòi đúng mã 1 và item_id đầu là một thẻ của lát gt2-cu trong ảnh chụp.
o=$($G so gt2-cu "$W/cu.json"); rc=$?; echo "$o"
[ $rc = 1 ] || { echo "ĐỎ: bản đột biến — phép so thoát $rc, cần đúng 1 (lát cũ bị ghi lại)"; exit 1; }
id=$(sed -n 's/.* · item_id đầu \([0-9][0-9]*\).*/\1/p' <<<"$o" | head -1)
[ -n "$id" ] || { echo "ĐỎ: bản đột biến — phép so không ghim item_id"; exit 1; }
node -e 'const j=JSON.parse(require("fs").readFileSync(process.argv[1],"utf8")); process.exit(Object.hasOwn(j, process.argv[2]) ? 0 : 1)' "$W/cu.json" "$id" \
  || { echo "ĐỎ: item_id đầu $id không thuộc lát gt2-cu trong ảnh chụp"; exit 1; }
echo "  chiều đỏ ghim item_id $id"
echo "== chiều đỏ: cach sai lớp (suy-ra ghi thành album)"
DOT5=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$W" "$DOT" "$DOT5"; xoa_thu $DB' EXIT
sed -i '' 's/trung_voi: null, cach: l\.cach,/trung_voi: null, cach: l.cach === "suy-ra" ? "album" : l.cach,/' "$DOT5/pipeline/lib/ghep-mau.mjs"
cmp -s "$DOT5/pipeline/lib/ghep-mau.mjs" pipeline/lib/ghep-mau.mjs && { echo "ĐỎ: không cấy được đột biến cach"; exit 1; }
node "$DOT5/pipeline/label-ghep.mjs" --lat gt2-moi --lam-lai >/dev/null || exit 1
o=$($G kiem-lop gt2-moi); rc=$?; echo "$o"
[ $rc = 1 ] || { echo "ĐỎ: cach sai lớp mà kiem-lop thoát $rc"; exit 1; }
grep -q 'lệch lớp hay thiếu luat/cach [1-9][0-9]* · item_id đầu [0-9]' <<<"$o" || { echo "ĐỎ: cach sai lớp mà kiem-lop không đếm lệch, không ghim item_id"; exit 1; }
echo "  chiều đỏ cach ghim item_id"
echo "E7 xanh · chiều đỏ đúng"
