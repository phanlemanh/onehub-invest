#!/usr/bin/env bash
# lan-dang-don-vi.sh — E1 (AC-1), E4 (AC-3): ma trận lanDang ↔ ganBaiAnh (ca điểm + tích đủ bảy chiều, 192 ô) và dấu cach, test thuần (không DB).
# Chiều đỏ: bản tạm HEAD đổi luật hoà sang «bài chữ đứng trước thắng» trong gop-anh.mjs → ô hoà phải đỏ, thông điệp ghim tên ô.
# Chiều đỏ E4: bản tạm HEAD ghi album cho nối chữ ↔ ảnh → ca cach đỏ, thông điệp ghim post_id.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
. _acceptance/lop-bai-dang-chung/probes/ban-tam.sh
echo "== chiều xanh"
(cd pipeline && node --test tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e1-xanh.log" 2>&1; x=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e1-xanh.log"
[ $x -eq 0 ] || { echo "ĐỎ: ma trận không xanh trên HEAD"; exit 1; }
echo "== chiều đỏ: hoà → bài chữ đứng trước thắng"
D=$(ban_tam HEAD) || { echo "ĐỎ: không dựng được bản tạm"; exit 1; }; trap 'rm -rf "$D"' EXIT
sed -i '' 's/if (sau !== bestSau) return sau;/if (sau !== bestSau) return !sau;/' "$D/pipeline/lib/gop-anh.mjs"
grep -q 'return !sau;' "$D/pipeline/lib/gop-anh.mjs" || { echo "ĐỎ: không cấy được đột biến"; exit 1; }
(cd "$D/pipeline" && node --test tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e1-do.log" 2>&1; d=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e1-do.log"
[ $d -ne 0 ] || { echo "ĐỎ: bản đột biến vẫn xanh — test không bắt luật hoà"; exit 1; }
grep -q "ô hoà hai phía" "${TMPDIR:-/tmp}/gt2-e1-do.log" || { echo "ĐỎ: bản đột biến đỏ nhưng không ghim ô hoà"; exit 1; }
# Vòng 2: ma trận tích đủ chiều — các ô hoà ghép được (cùng nhóm, cùng người, trong cửa sổ, đủ khoá, có chữ: hai ô) phải đỏ, ô khác giữ xanh.
nh=$(grep -c "^✖ ô ma trận hoà" "${TMPDIR:-/tmp}/gt2-e1-do.log"); nk=$(grep "^✖ ô ma trận" "${TMPDIR:-/tmp}/gt2-e1-do.log" | grep -vc "^✖ ô ma trận hoà")
echo "  ô ma trận đỏ trên bản đột biến: hoà $nh · khác $nk"
[ "$nh" -ge 2 ] && [ "$nk" = 0 ] || { echo "ĐỎ: đột biến hoà không đỏ đúng các ô hoà của ma trận"; exit 1; }
# E4 (REJECT vòng 3): chiều đỏ riêng — bản đột biến ghi album cho mọi nối chữ ↔ ảnh; ca cach phải đỏ và ghim post_id ảnh (a1).
echo "== chiều đỏ E4: nối chữ ↔ ảnh ghi album"
D4=$(ban_tam HEAD) || { echo "ĐỎ: không dựng được bản tạm E4"; exit 1; }; trap 'rm -rf "$D" "$D4"' EXIT
sed -i '' 's/cach: khoaCuaAnh.has(id) ? "album" : "suy-ra" })/cach: "album" })/' "$D4/pipeline/lib/lan-dang.mjs"
grep -q 'vai: "anh", cach: "album" })' "$D4/pipeline/lib/lan-dang.mjs" || { echo "ĐỎ: không cấy được đột biến E4"; exit 1; }
(cd "$D4/pipeline" && node --test --test-name-pattern="^cach: " tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e4-do.log" 2>&1; d4=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e4-do.log"
[ $d4 -ne 0 ] || { echo "ĐỎ: bản đột biến E4 vẫn xanh — ca cach không bắt nối album sai"; exit 1; }
grep -q "bài mang album khi không có album_meta: a1" "${TMPDIR:-/tmp}/gt2-e4-do.log" || { echo "ĐỎ: bản đột biến E4 đỏ nhưng không ghim post_id a1"; exit 1; }
echo "E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ; E4 nối chữ ↔ ảnh ghi album đỏ, ghim a1)"
