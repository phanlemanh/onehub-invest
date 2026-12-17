#!/usr/bin/env bash
# HT44 AC-4 vế «danh sách ghim lệch DB → lệnh dừng mã 2, gọi tên mã lệch».
# Chỉ đọc DB `oneinvest` (chế độ `ma` gọi maDai → kiemGhim). Không sửa cây kho: chép acceptance.mjs vào cây tạm,
# symlink app/, db/, data-api/, scripts/lib/ về kho, thay ma-dai-32.json bằng bản cấy lệch.
# Ba ca đỏ (mỗi ca phải thoát 2 và in đúng mã cấy) + đối chứng xanh (danh sách thật thoát 0 ở chế độ `ma`).
set -u
ROOT=$(cd "$(dirname "$0")/../../.." && pwd)
SRC="$ROOT/scripts/chuyen-huong-ma-thi-truong"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/scripts/chuyen-huong-ma-thi-truong"
ln -s "$ROOT/app" "$T/app"; ln -s "$ROOT/db" "$T/db"; ln -s "$ROOT/data-api" "$T/data-api"; ln -s "$ROOT/scripts/lib" "$T/scripts/lib"
cp "$SRC/acceptance.mjs" "$T/scripts/chuyen-huong-ma-thi-truong/"
loi=0
ca() { # tên, biểu thức node biến đổi mảng m, mã phải hiện trong lời dừng
  local ten=$1 bd=$2 cho=$3
  node -e 'const fs=require("fs");const j=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));let m=j.ma;'"$bd"';j.ma=m;fs.writeFileSync(process.argv[2],JSON.stringify(j))' \
    "$SRC/ma-dai-32.json" "$T/scripts/chuyen-huong-ma-thi-truong/ma-dai-32.json"
  local out; out=$(node "$T/scripts/chuyen-huong-ma-thi-truong/acceptance.mjs" ma 2>&1); local e=$?
  local dong; dong=$(printf '%s\n' "$out" | grep -m1 '^chm:' || true)
  if [ "$e" = 2 ] && printf '%s' "$dong" | grep -qF -- "$cho"; then echo "ok   $ten → thoát 2, gọi tên $cho"; echo "     $dong"
  else echo "FAIL $ten → thoát $e, chờ 2 kèm «$cho»"; printf '%s\n' "$out" | tail -3; loi=$((loi+1)); fi
}
ca "mã không có thị trường" 'm[0]="vn-tinh-khong-co"' "vn-tinh-khong-co"
ca "tiền tố không khớp tên (Tỉnh An Giang ghi vn-thanh-pho-)" 'm=m.map(x=>x==="vn-tinh-an-giang"?"vn-thanh-pho-an-giang":x)' "vn-thanh-pho-an-giang"
ca "mã trùng (31 mã khác nhau)" 'm[1]=m[0]' "31 mã khác nhau"
# Đối chứng xanh: danh sách thật qua kiemGhim, chế độ `ma` thoát 0.
cp "$SRC/ma-dai-32.json" "$T/scripts/chuyen-huong-ma-thi-truong/ma-dai-32.json"
out=$(node "$T/scripts/chuyen-huong-ma-thi-truong/acceptance.mjs" ma 2>&1); e=$?
if [ "$e" = 0 ]; then echo "ok   đối chứng xanh: danh sách ghim thật → chế độ ma thoát 0 ($(printf '%s\n' "$out" | tail -1))"
else echo "FAIL đối chứng xanh: danh sách thật thoát $e"; printf '%s\n' "$out" | tail -5; loi=$((loi+1)); fi
[ "$loi" = 0 ] && { echo "ghim-lech: PASS (3 ca lệch dừng mã 2 gọi tên, đối chứng xanh)"; exit 0; }
echo "ghim-lech: FAIL ($loi ca)"; exit 1
