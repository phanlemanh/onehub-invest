#!/usr/bin/env bash
# lan-dang-album.sh — E3 (AC-2): ma trận album của lanDang, fixture rút qua bộ nạp GT0 (albumMetaOf), test thuần (không DB).
# Chiều đỏ: bản tạm HEAD gán từng ảnh album theo luật thời gian (giữ khoá, giữ cach) → ô «album vắt hai bài chữ» phải đỏ.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
. _acceptance/lop-bai-dang-chung/probes/ban-tam.sh
echo "== chiều xanh"
(cd pipeline && node --test tests/lan-dang-album.test.mjs) > "${TMPDIR:-/tmp}/gt2-e3-xanh.log" 2>&1; x=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e3-xanh.log"
[ $x -eq 0 ] || { echo "ĐỎ: ma trận album không xanh trên HEAD"; exit 1; }
echo "== chiều đỏ: mỗi ảnh album theo luật thời gian"
D=$(ban_tam HEAD) || { echo "ĐỎ: không dựng được bản tạm"; exit 1; }; trap 'rm -rf "$D"' EXIT
sed -i '' 's/chuCuaAnh.set(a.post_id, lanId);/chuCuaAnh.set(a.post_id, ganGio.get(a.post_id) ?? lanId);/' "$D/pipeline/lib/lan-dang.mjs"
grep -q 'ganGio.get(a.post_id) ?? lanId' "$D/pipeline/lib/lan-dang.mjs" || { echo "ĐỎ: không cấy được đột biến"; exit 1; }
(cd "$D/pipeline" && node --test tests/lan-dang-album.test.mjs) > "${TMPDIR:-/tmp}/gt2-e3-do.log" 2>&1; d=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e3-do.log"
[ $d -ne 0 ] || { echo "ĐỎ: bản đột biến vẫn xanh — test không bắt khoá album"; exit 1; }
grep -E "^not ok|✖" "${TMPDIR:-/tmp}/gt2-e3-do.log" | grep -q "album vắt hai bài chữ" || { echo "ĐỎ: bản đột biến đỏ nhưng không ghim ô album vắt hai bài chữ"; exit 1; }
echo "E3 xanh · chiều đỏ đúng (ô album vắt hai bài chữ đỏ trên bản đột biến)"
