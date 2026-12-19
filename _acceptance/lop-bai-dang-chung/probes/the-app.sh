#!/usr/bin/env bash
# the-app.sh — E8 (AC-7): thẻ gắn nhãn hiện «M ảnh cùng album», test thuần app (jsdom, không DB).
# Fixture ghep là đầu ra thật của ghepChoMau (lát cũ: khuôn cột trước GT2). Hai chiều đỏ trên bản tạm HEAD:
#   (a) ghepHien coi lần đăng không phải «suy-ra» là album (lát cũ không cach hiện nhãn album) → ca «trạng thái lát cũ» đỏ;
#   (b) thẻ in mã bài vào data-* → ca «mã bài» đỏ, thông điệp ghim post_id.
set -uo pipefail
cd "$(git rev-parse --show-toplevel)"
. _acceptance/lop-bai-dang-chung/probes/ban-tam.sh
T=tests/labels-anh-lan-dang.test.tsx
L="${TMPDIR:-/tmp}/gt2-e8"
echo "== chiều xanh"
(cd app && node --import tsx --test "$T") > "$L-xanh.log" 2>&1; x=$?
grep -E "^ℹ (tests|pass|fail)" "$L-xanh.log"
[ $x -eq 0 ] || { echo "ĐỎ: test thẻ không xanh trên HEAD"; exit 1; }
D=$(ban_tam HEAD) || { echo "ĐỎ: không dựng được bản tạm"; exit 1; }; trap 'rm -rf "$D"' EXIT
LIB="$D/app/src/lib/labels-anh.ts"; THE="$D/app/src/components/ops/labels/anh-bai.tsx"
cp "$LIB" "$LIB.goc"; cp "$THE" "$THE.goc"

echo "== chiều đỏ (a): lát cũ không cach hiện nhãn album"
sed -i '' 's/g.cach === "album" \&\& g.so_anh_album > 0 ? { soAnhAlbum: g.so_anh_album }/g.cach !== "suy-ra" ? { soAnhAlbum: g.so_anh_album || g.anh_refs.length }/' "$LIB"
grep -q 'g.cach !== "suy-ra"' "$LIB" || { echo "ĐỎ: không cấy được đột biến (a)"; exit 1; }
(cd "$D/app" && node --import tsx --test "$T") > "$L-do-a.log" 2>&1; d=$?
grep -E "^ℹ (tests|pass|fail)" "$L-do-a.log"
[ $d -ne 0 ] || { echo "ĐỎ: bản đột biến (a) vẫn xanh — test không bắt lát cũ"; exit 1; }
grep -E "^✖" "$L-do-a.log" | grep -q "trạng thái lát cũ" || { echo "ĐỎ: bản đột biến (a) đỏ nhưng không ghim trạng thái lát cũ"; exit 1; }
cp "$LIB.goc" "$LIB"

echo "== chiều đỏ (b): thẻ in mã bài vào data-*"
sed -i '' 's/khongChu: !g.chu_ref,/khongChu: !g.chu_ref, maBai: g.chu_ref ?? g.anh_refs[0],/' "$LIB"
sed -i '' 's/data-labels-anh="">/data-labels-anh="" data-post={String((ghep as Record<string, unknown> | null)?.maBai ?? "")}>/' "$THE"
grep -q 'maBai: g.chu_ref' "$LIB" && grep -q 'data-post=' "$THE" || { echo "ĐỎ: không cấy được đột biến (b)"; exit 1; }
(cd "$D/app" && node --import tsx --test "$T") > "$L-do-b.log" 2>&1; d=$?
grep -E "^ℹ (tests|pass|fail)" "$L-do-b.log"
[ $d -ne 0 ] || { echo "ĐỎ: bản đột biến (b) vẫn xanh — test không bắt mã bài"; exit 1; }
grep -qE "mã bài PID-[A-Z0-9-]+ lộ trong HTML" "$L-do-b.log" || { echo "ĐỎ: bản đột biến (b) đỏ nhưng không ghim post_id"; exit 1; }
grep -oE "mã bài PID-[A-Z0-9-]+ lộ trong HTML của thẻ [a-z-]+" "$L-do-b.log" | head -1
echo "E8 xanh · chiều đỏ đúng (lát cũ hiện album → đỏ; mã bài vào data-* → đỏ, ghim post_id)"
