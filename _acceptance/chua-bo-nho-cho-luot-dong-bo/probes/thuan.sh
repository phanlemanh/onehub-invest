#!/usr/bin/env bash
# thuan.sh — HT130: chạy các ca không cần DB của một tiêu chí; không gọi cloud, không đọc nhật ký máy thu.
#   bash _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/thuan.sh HT130-AC-1      (1, 2, 3, 5, 7)
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_HEAP_MB NODE_OPTIONS
TEP=scripts/do-bo-nho.test.mjs
case "${1:-}" in
  HT130-AC-1) CA="chi-buoc-sync doi-tran gia-tri-xau node-that dau-cach node-options-co-san chieu-do" ;;
  HT130-AC-2) CA="ket-cuc so-do khong-don luong-con dau-ra-dong chieu-do" ;;
  HT130-AC-3) CA="tep-vang loi-luc-bat loi-luc-thoat chieu-do" ;;
  HT130-AC-5) CA="nguong tran tu-huy giu dong mat-do khong-do hai-luot ngat-137 luot-chet mat-trang-thai lan-doc-dau nhac cloud-sync-cu chu chieu-do" ;;
  HT130-AC-7) CA="bay-ben-doc danh-sach chieu-do" ;;
  *) echo "thuan.sh: cần HT130-AC-1, 2, 3, 5 hay 7"; exit 2 ;;
esac
RA="$(mktemp "${TMPDIR:-/tmp}/ht130-thuan.XXXXXX")"
trap 'rm -f "$RA"' EXIT
node --test --test-reporter=spec --test-name-pattern="^$1([/ ]|\$)" "$TEP" 2>&1 | tee "$RA"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
# Mẫu tên không khớp ca nào thì node vẫn thoát 0: danh sách ca viết trước, thiếu ca nào thì đỏ, nêu tên.
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "thuan.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA" || { echo "thuan.sh: có ca bị bỏ qua"; exit 1; }
echo "thuan.sh: $(echo $CA | wc -w | tr -d ' ') ca đạt"
