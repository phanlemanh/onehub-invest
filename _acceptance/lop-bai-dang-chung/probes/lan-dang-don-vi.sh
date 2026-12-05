#!/usr/bin/env bash
# lan-dang-don-vi.sh — E1 (AC-1), E4 (AC-3): ma trận lanDang ↔ ganBaiAnh và dấu cach, test thuần (không DB).
# Chiều đỏ: bản tạm HEAD đổi luật hoà sang «bài chữ đứng trước thắng» trong gop-anh.mjs → ô hoà phải đỏ, thông điệp ghim tên ô.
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
echo "E1/E4 xanh · chiều đỏ đúng (ô hoà hai phía đỏ trên bản đột biến)"
