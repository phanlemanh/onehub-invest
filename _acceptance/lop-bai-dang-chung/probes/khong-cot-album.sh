#!/usr/bin/env bash
# khong-cot-album.sh — E12 (AC-10): docAlbum chịu được DB chưa có cột album_meta, và nhánh không thêm migration.
# Vòng 2 (REJECT vòng 1: chỉ client giả): bốn ca chạy câu SQL thật của docAlbum trên DB của lượt — db/db-thu.sh --chay chép từ bản
# mẫu (trên M5: bản chép DB máy thu, DB_THU_NGUON=oneinvest_may_thu), mỗi ca BEGIN…ROLLBACK (khong-cot-album.mjs): nguyên trạng ·
# chưa có cột · có cột mà NULL · có giá trị (khoá cấy qua bộ nạp GT0, kèm ca dòng cũ). Ca client giả của lan-dang.test.mjs vẫn chạy.
# Chiều đỏ: bản tạm HEAD bỏ bước kiểm cột của docAlbum → ca «chua-co-cot» đỏ trên cùng DB của lượt, thông điệp ghim tên ca.
# Chạm DB (DB của lượt, không DB chung): chạy trên M5 (soát) hoặc khi giữ s4.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
P=_acceptance/lop-bai-dang-chung/probes
if [ -z "${DATABASE_URL:-}" ] || [[ "$DATABASE_URL" != *oneinvest_suite_gt2_* ]]; then
  exec bash db/db-thu.sh oneinvest_suite_gt2_e12 --chay bash "$0"
fi
echo "DB của lượt: localhost:5433/${DATABASE_URL##*/} · sha $(git rev-parse HEAD)"
. $P/ban-tam.sh
moi=$(git diff --name-only --diff-filter=A "$(git merge-base HEAD origin/main)" HEAD -- db/migrations | wc -l | tr -d ' ')
echo "migration mới trên nhánh: $moi"
[ "$moi" = "0" ] || { echo "ĐỎ: nhánh thêm migration"; exit 1; }
(cd pipeline && node --test --test-name-pattern='docAlbum' tests/lan-dang.test.mjs) > "${TMPDIR:-/tmp}/gt2-e12.log" 2>&1 || { echo "ĐỎ: ca docAlbum client giả không xanh"; exit 1; }
echo "== chiều xanh: docAlbum trên DB của lượt"
node $P/khong-cot-album.mjs --goc "$PWD" || { echo "ĐỎ: docAlbum đỏ trên DB của lượt"; exit 1; }
D=$(ban_tam HEAD) || exit 1; trap 'rm -rf "$D"' EXIT
sed -i '' 's/if (!cot.length) return new Map();/\/\/ đột biến: bỏ kiểm cột/' "$D/pipeline/lib/lan-dang.mjs"
cmp -s "$D/pipeline/lib/lan-dang.mjs" pipeline/lib/lan-dang.mjs && { echo "ĐỎ: không cấy được đột biến"; exit 1; }
echo "== chiều đỏ: bản bỏ kiểm cột"
o=$(node $P/khong-cot-album.mjs --goc "$D"); rc=$?; echo "$o"
[ $rc -eq 1 ] || { echo "ĐỎ: bản đột biến vẫn xanh (thoát $rc)"; exit 1; }
grep -q "ca chua-co-cot: ĐỎ" <<<"$o" || { echo "ĐỎ: chiều đỏ không ghim ca chưa có cột"; exit 1; }
echo "E12 xanh · chiều đỏ đúng"
