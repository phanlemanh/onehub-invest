#!/usr/bin/env bash
# ba-noi-truoc-sau.sh <transform|doc-anh> — E5 (AC-4) / E6 (AC-5): chạy nơi đọc ở bản sha main (trước) và bản HEAD (sau) trên cùng
# một DB thử chép theo GT2_NGUON, so kết quả: số khoá so > 0, lệch 0. Chiều đỏ trên bản tạm HEAD có đột biến: lệch > 0, ghim khoá đầu.
# transform: tin S03 → post_id ảnh ghép (baiAnhCuaTin); thêm: transform-media.mjs không còn gọi ganBaiAnh. Đột biến: bỏ lọc tin.
#   Vòng 3: tin có ảnh mang khoá album (SQL độc lập) ở bản trước hay bản sau bỏ khỏi phép so, đếm riêng — bản chép đã có album.
# doc-anh: bài chỉ-ảnh → đã gán/không gán, bài trong tập đọc → sha256 ảnh (napTapDoc); khoá có album bỏ khỏi phép so (bản trước
#   GT2 không biết album), đếm riêng. Đột biến: bỏ ảnh ghép khỏi lượt ảnh của bài chữ.
#   Vòng 3: so thêm lý do loại của bài chữ (không cần kho ảnh: «het-anh» thành «khong-anh» khi bỏ ảnh ghép), bỏ bài chữ dính album.
#   Vòng 2 — nguồn ghép khớp: cấy cặp album (ảnh đã gán + ảnh chưa gán cùng người) lên DB thử qua bộ nạp GT0, rồi kiểm quan hệ cach ↔
#   nguồn trên mọi bài chỉ-ảnh (album ⇔ có khoá album đọc bằng SQL độc lập; ảnh cấy phải thành đã gán). Đột biến: napTapDoc bỏ kemAlbum.
#   Vòng 5 (REJECT vòng 4: M5 không có kho ảnh nên phần sha256 và luật ảnh riêng/ghép xanh mà chưa đo): doc-anh dựng kho ảnh tạm
#   (SNAPSHOTS_DIR) cho mọi tệp của 200 lần đăng có chữ và ảnh ghép, bản trước và bản sau đọc cùng kho; --so đòi > 0 khoá tap: được so,
#   nguồn ghép đòi tập đọc có cả ảnh riêng lẫn ảnh ghép.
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
CAN=()
if [ "$NOI" = doc-anh ]; then
  export SNAPSHOTS_DIR="$W/kho"; $M --noi kho-tam --goc "$PWD" --ra "$SNAPSHOTS_DIR" || { echo "ĐỎ: không dựng được kho ảnh tạm"; exit 1; }
  CAN=(--can tap:)
fi
$M --noi $NOI --goc "$TRUOC" --ra "$W/truoc.json" || exit 1
$M --noi $NOI --goc "$PWD" --ra "$W/sau.json" || exit 1
BO=(--bo "$W/truoc.json.bo.json" --bo "$W/sau.json.bo.json")
echo "== chiều xanh"; $M --so "$W/truoc.json" "$W/sau.json" ${BO[@]+"${BO[@]}"} ${CAN[@]+"${CAN[@]}"}; x=$?
[ $x -eq 0 ] || { echo "ĐỎ: chiều xanh thoát $x (1 = lệch, 3 = không có gì để so)"; exit 1; }
if [ "$NOI" = transform ]; then
  n=$(grep -c ganBaiAnh pipeline/transform-media.mjs); echo "  ganBaiAnh trong transform-media.mjs: $n"; [ "$n" = 0 ] || { echo "ĐỎ"; exit 1; }
  sed -i '' 's/    if (!offerId) continue;/    \/\/ đột biến: bỏ lọc tin/' "$DOT/pipeline/transform-media.mjs"
else
  sed -i '' 's/, \.\.\.(theoChu\.get(p\.post_id) ?? \[\])\.flatMap([^]]*\]/]/' "$DOT/pipeline/lib/vlm-anh.mjs"
fi
cmp -s "$DOT/pipeline/transform-media.mjs" pipeline/transform-media.mjs && cmp -s "$DOT/pipeline/lib/vlm-anh.mjs" pipeline/lib/vlm-anh.mjs && { echo "ĐỎ: không cấy được đột biến"; exit 1; }
$M --noi $NOI --goc "$DOT" --ra "$W/dot.json" || exit 1
echo "== chiều đỏ"; $M --so "$W/truoc.json" "$W/dot.json" ${BO[@]+"${BO[@]}"} ${CAN[@]+"${CAN[@]}"}; d=$?
[ $d -eq 1 ] || { echo "ĐỎ: bản đột biến không lệch (thoát $d)"; exit 1; }
if [ "$NOI" = doc-anh ]; then
  echo "== nguồn ghép khớp: cấy album trên DB thử, kiểm cach ↔ nguồn"
  $M --noi nguon-anh --goc "$PWD"; n=$?
  [ $n -eq 0 ] || { echo "ĐỎ: nguồn ghép không khớp (thoát $n; 3 = không cấy được album hay tập đọc thiếu ảnh riêng/ghép)"; exit 1; }
  DOT3=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$W" "$TRUOC" "$DOT" "$DOT3"; xoa_thu $DB' EXIT
  sed -i '' 's/  const posts = kemAlbum(bai, await docAlbum(client));/  const posts = bai;/' "$DOT3/pipeline/lib/vlm-anh.mjs"
  cmp -s "$DOT3/pipeline/lib/vlm-anh.mjs" pipeline/lib/vlm-anh.mjs && { echo "ĐỎ: không cấy được đột biến bỏ kemAlbum"; exit 1; }
  o=$($M --noi nguon-anh --goc "$DOT3"); n=$?; echo "$o"
  [ $n -eq 1 ] || { echo "ĐỎ: napTapDoc bỏ kemAlbum mà phép kiểm nguồn không đỏ (thoát $n)"; exit 1; }
  grep -q 'vi phạm đầu: post_id [^ ]' <<<"$o" || { echo "ĐỎ: chiều đỏ nguồn không ghim post_id"; exit 1; }
  echo "  chiều đỏ nguồn đúng"
  echo "== đường ghi: tác tử vlm-anh-s03, model giả, DB thử (BEGIN…ROLLBACK)"
  GHI="node --import tsx --test --test-name-pattern=GT2 tests/vlm-anh-s03-db.itest.ts"
  (cd agent && $GHI) > "$W/ghi.log" 2>&1; g=$?; grep -E "GT2 AC-5 đường ghi:|^ℹ (pass|fail)" "$W/ghi.log"
  [ $g -eq 0 ] || { echo "ĐỎ: ca đường ghi đỏ trên HEAD"; exit 1; }
  # Bản tạm riêng: bản $DOT đã mang đột biến bỏ ảnh ghép, sẽ làm ca này đỏ vì lý do khác.
  DOT2=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$W" "$TRUOC" "$DOT" "$DOT2" "$DOT3"; xoa_thu $DB' EXIT
  sed -i '' 's/nguon: a.nguon, cach: a.cach, /nguon: a.nguon, /' "$DOT2/agent/src/agents/vlm-anh-s03.ts"
  grep -q 'cach: a.cach' "$DOT2/agent/src/agents/vlm-anh-s03.ts" && { echo "ĐỎ: không cấy được đột biến tác tử"; exit 1; }
  (cd "$DOT2/agent" && $GHI) > "$W/ghi-do.log" 2>&1 && { echo "ĐỎ: tác tử bỏ cach mà ca đường ghi vẫn xanh"; exit 1; }
  grep -q "thiếu cach hay cach lạ" "$W/ghi-do.log" && grep -q "t_gt2_chu" "$W/ghi-do.log" || { echo "ĐỎ: ca đường ghi đỏ nhưng không ghim cach thiếu ở post_id"; exit 1; }
  echo "  chiều đỏ đường ghi đúng (ghim post_id t_gt2_chu)"
  # Vòng 5: tác tử ghi suy-ra cho mọi ảnh (cach có mặt, thuộc tập cho phép, nhưng sai nguồn ở ảnh riêng) phải làm ca đường ghi đỏ.
  DOT4=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$W" "$TRUOC" "$DOT" "$DOT2" "$DOT3" "$DOT4"; xoa_thu $DB' EXIT
  sed -i '' 's/nguon: a.nguon, cach: a.cach, /nguon: a.nguon, cach: "suy-ra", /' "$DOT4/agent/src/agents/vlm-anh-s03.ts"
  grep -q 'cach: a.cach' "$DOT4/agent/src/agents/vlm-anh-s03.ts" && { echo "ĐỎ: không cấy được đột biến cach sai nguồn"; exit 1; }
  (cd "$DOT4/agent" && $GHI) > "$W/ghi-do4.log" 2>&1 && { echo "ĐỎ: tác tử ghi suy-ra cho ảnh riêng mà ca đường ghi vẫn xanh"; exit 1; }
  grep -q "t_gt2_chu cach suy-ra không khớp nguon rieng" "$W/ghi-do4.log" || { echo "ĐỎ: ca đường ghi đỏ nhưng không ghim cach sai nguồn ở post_id"; exit 1; }
  echo "  chiều đỏ cach sai nguồn đúng (ghim post_id t_gt2_chu)"
fi
echo "E$([ "$NOI" = transform ] && echo 5 || echo 6) xanh · chiều đỏ đúng"
