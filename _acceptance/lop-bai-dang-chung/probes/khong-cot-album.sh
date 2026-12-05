#!/usr/bin/env bash
# khong-cot-album.sh — E12 (AC-10): docAlbum chịu được DB chưa có cột album_meta (ca client giả trong lan-dang.test.mjs: chưa có
# cột → rỗng, có cột NULL → rỗng, có giá trị → đọc được), và nhánh không thêm migration.
# Chiều đỏ: bản tạm HEAD bỏ bước kiểm cột của docAlbum → ca «chưa có cột» đỏ, thông điệp ghim tên ca.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
. _acceptance/lop-bai-dang-chung/probes/ban-tam.sh
(cd pipeline && node --test --test-name-pattern='docAlbum' tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e12.log" 2>&1; x=$?
grep -E "^ℹ (tests|pass|fail)" "${TMPDIR:-/tmp}/gt2-e12.log"
[ $x -eq 0 ] || { echo "ĐỎ: ca docAlbum không xanh"; exit 1; }
moi=$(git diff --name-only --diff-filter=A "$(git merge-base HEAD origin/main)" HEAD -- db/migrations | wc -l | tr -d ' ')
echo "migration mới trên nhánh: $moi"
[ "$moi" = "0" ] || { echo "ĐỎ: nhánh thêm migration"; exit 1; }
D=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$D"' EXIT
sed -i '' 's/if (!cot.length) return new Map();/\/\/ đột biến: bỏ kiểm cột/' "$D/pipeline/lib/lan-dang.mjs"
(cd "$D/pipeline" && node --test --test-name-pattern='docAlbum' tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e12-do.log" 2>&1 && { echo "ĐỎ: bản đột biến vẫn xanh"; exit 1; }
grep -q "chưa có cột album_meta" "${TMPDIR:-/tmp}/gt2-e12-do.log" || { echo "ĐỎ: không ghim ca chưa có cột"; exit 1; }
echo "E12 xanh · chiều đỏ đúng"
