#!/usr/bin/env bash
# do-that-kiem.sh — DA75 E5, E6: chạy do-that trên DB nguồn (phiên chỉ đọc) rồi chạy ba chiều đỏ. Mỗi chiều đỏ phải thoát 1 và in
# đúng thông điệp trong dòng KHONG DAT; chiều nào không đỏ thì cả lệnh thoát 1.
set -euo pipefail
ROOT=$(git -C "$(dirname "$0")" rev-parse --show-toplevel); cd "$ROOT"
. pipeline/scripts/bi-danh-toa/nguon.sh
NGUON=$(chon_nguon); export DATABASE_URL=postgres://oneinvest:oneinvest@localhost:5433/$NGUON
echo "nguồn đo: $NGUON"
DO=(node pipeline/scripts/bi-danh-toa/do-that.mjs --chi-doc)
"${DO[@]}"
while IFS='|' read -r co mau; do
  set +e; ra=$("${DO[@]}" "$co" 2>&1); rc=$?; set -e
  dong=$(grep '^KHONG DAT: ' <<< "$ra" || true)
  [ "$rc" = 1 ] && grep -qF "$mau" <<< "$dong" || { echo "✗ chiều đỏ $co: thoát $rc, mong 1 kèm «$mau», có «${dong:-không có dòng KHONG DAT}»"; exit 1; }
  echo "chiều đỏ $co: đỏ đúng · $dong"
done <<'DS'
--lech-toa|doi toa: 1
--roi-vung|roi vung: 1
--bo-he|ô «H2» không đạt
DS
echo "do-that-kiem: ĐẠT"
