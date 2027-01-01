#!/usr/bin/env bash
# app.sh — LC3: các ca của khối «Luật cấu trúc danh bạ» trên màn. Không DB, không mạng. Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/app.sh LC3-AC-7
set -uo pipefail
cd "$(dirname "$0")/../../../app" || exit 2
case "${1:-}" in
  LC3-AC-7) CA="tam-o bon-nhan vi-du ngay-ho mot-ngay dang-tai chua-co doc-hong dung-do hong-json thieu-dong ghi-lai cau-doc gan-trang chieu-do" ;;
  *) echo "app.sh: cần LC3-AC-7"; exit 2 ;;
esac
RA="$(mktemp "${TMPDIR:-/tmp}/lc3-app.XXXXXX")"
trap 'rm -f "$RA"' EXIT
node --import tsx --test --test-reporter=spec --test-name-pattern="^$1/" tests/luat-danh-ba.test.tsx 2>&1 | tee "$RA"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
# Mẫu tên không khớp ca nào thì node vẫn thoát 0: danh sách ca viết trước, thiếu ca nào thì đỏ, nêu tên.
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "app.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA" || { echo "app.sh: có ca bị bỏ qua"; exit 1; }
echo "app.sh: $(echo $CA | wc -w | tr -d ' ') ca đạt"
