#!/usr/bin/env bash
# thuan.sh — LC3: chạy các ca không cần DB. Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
#   bash _acceptance/kiem-luat-cau-truc-hang-dem/probes/thuan.sh LC3-AC-4
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
case "${1:-}" in
  LC3-AC-4) CA="dem-dau them-mot doi-cho quay-lai bay-dem moi-l7-vang bat-dau-rong khong-khoa khong-do-duoc doi-ban mat-moc theo-chu bam chieu-do" ;;
  *) echo "thuan.sh: cần LC3-AC-4"; exit 2 ;;
esac
RA="$(mktemp "${TMPDIR:-/tmp}/lc3-thuan.XXXXXX")"
trap 'rm -f "$RA"' EXIT
node --test --test-reporter=spec --test-name-pattern="^$1/" pipeline/tests/luat-danh-ba.test.mjs 2>&1 | tee "$RA"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
# Mẫu tên không khớp ca nào thì node vẫn thoát 0: danh sách ca viết trước, thiếu ca nào thì đỏ, nêu tên.
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "thuan.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA" || { echo "thuan.sh: có ca bị bỏ qua"; exit 1; }
echo "thuan.sh: $(echo $CA | wc -w | tr -d ' ') ca đạt"
