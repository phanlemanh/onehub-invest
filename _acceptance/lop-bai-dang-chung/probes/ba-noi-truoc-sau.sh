#!/usr/bin/env bash
# ba-noi-truoc-sau.sh <transform|doc-anh> — E5 (AC-4) / E6 (AC-5): chạy nơi đọc ở bản sha main (trước) và bản HEAD (sau) trên cùng
# một DB thử chép theo GT2_NGUON, so kết quả: số khoá so > 0, lệch 0. Chiều đỏ trên bản tạm HEAD có đột biến: lệch > 0, ghim khoá đầu.
# transform: tin S03 → post_id ảnh ghép (baiAnhCuaTin); thêm: transform-media.mjs không còn gọi ganBaiAnh. Đột biến: bỏ lọc tin.
# doc-anh: bài chỉ-ảnh → đã gán/không gán, bài trong tập đọc → sha256 ảnh (napTapDoc); thêm: mọi cach thuộc tập cho phép.
#   Đột biến: bỏ ảnh ghép khỏi lượt ảnh của bài chữ.
# Chạm DB: chỉ chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
NOI=${1:?transform|doc-anh}
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
. $P/dung-thu.sh; . $P/ban-tam.sh
DB=oneinvest_gt2_${NOI//-/_}
W=$(mktemp -d "${TMPDIR:-/tmp}/gt2-$NOI.XXXXXX"); TRUOC=$(ban_tam origin/main) || exit 1; DOT=$(ban_tam HEAD) || exit 1
trap 'rm -rf "$W" "$TRUOC" "$DOT"; xoa_thu $DB' EXIT
echo "sha trước (origin/main): $(git rev-parse origin/main) · sau (HEAD): $(git rev-parse HEAD)"
dung_thu $DB || exit 1
export DATABASE_URL; DATABASE_URL=$(url_thu $DB)
M="node $P/ba-noi-truoc-sau.mjs"
$M --noi $NOI --goc "$TRUOC" --ra "$W/truoc.json" || exit 1
$M --noi $NOI --goc "$PWD" --ra "$W/sau.json" || exit 1
echo "== chiều xanh"; $M --so "$W/truoc.json" "$W/sau.json"; x=$?
[ $x -eq 0 ] || { echo "ĐỎ: chiều xanh thoát $x (1 = lệch, 3 = không có gì để so)"; exit 1; }
if [ "$NOI" = transform ]; then
  n=$(grep -c ganBaiAnh pipeline/transform-media.mjs); echo "  ganBaiAnh trong transform-media.mjs: $n"; [ "$n" = 0 ] || { echo "ĐỎ"; exit 1; }
  sed -i '' 's/    if (!offerId) continue;/    \/\/ đột biến: bỏ lọc tin/' "$DOT/pipeline/transform-media.mjs"
else
  node -e 'const c=require(process.argv[1]); console.log(`  cach: ${c.co_cach}/${c.tong} ảnh có cach, sai ${c.sai}`); process.exit(c.sai || c.co_cach !== c.tong ? 1 : 0)' "$W/sau.json.cach.json" || { echo "ĐỎ: ảnh thiếu cach hay cach lạ"; exit 1; }
  sed -i '' 's/, \.\.\.(theoChu\.get(p\.post_id) ?? \[\])\.flatMap([^]]*\]/]/' "$DOT/pipeline/lib/vlm-anh.mjs"
fi
cmp -s "$DOT/pipeline/transform-media.mjs" pipeline/transform-media.mjs && cmp -s "$DOT/pipeline/lib/vlm-anh.mjs" pipeline/lib/vlm-anh.mjs && { echo "ĐỎ: không cấy được đột biến"; exit 1; }
$M --noi $NOI --goc "$DOT" --ra "$W/dot.json" || exit 1
echo "== chiều đỏ"; $M --so "$W/truoc.json" "$W/dot.json"; d=$?
[ $d -eq 1 ] || { echo "ĐỎ: bản đột biến không lệch (thoát $d)"; exit 1; }
echo "E$([ "$NOI" = transform ] && echo 5 || echo 6) xanh · chiều đỏ đúng"
