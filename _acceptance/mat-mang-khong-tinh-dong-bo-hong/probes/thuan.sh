#!/usr/bin/env bash
# thuan.sh — HT115: chạy các ca không cần DB của một tiêu chí; không gọi cloud, không đọc nhật ký máy thu.
#   bash _acceptance/mat-mang-khong-tinh-dong-bo-hong/probes/thuan.sh HT115-AC-1      (1, 2, 8, 11)
# Thoát 0 mọi ca đạt · 1 có ca đỏ, thiếu ca hay ca bị bỏ qua · 2 gõ sai.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_TRAN_GIAY CLOUD_SYNC_DOI_TOI_DA \
  CLOUD_SYNC_HONG_N CLOUD_SYNC_HONG_PHUT CLOUD_SYNC_LOG
case "${1:-}" in
  HT115-AC-1)  TEP=scripts/cloud-sync-hong.test.mjs; CA="phat-lai-2912 phat-lai-0507 hai-dot lien-nhau chieu-do" ;;
  HT115-AC-2)  TEP=scripts/cloud-sync-hong.test.mjs; CA="muoi-mot-ca chieu-do" ;;
  HT115-AC-11) TEP=scripts/cloud-sync-hong.test.mjs
               CA="ngay-xen-ke hai-dot ba-dot mot-dot-14 qua-24-gio xen-loi-khac loi-gui dang-tat khong-cat qua-mep khac-cong-hai-dot dong-do nhat-ky-that chieu-do" ;;
  HT115-AC-8)  TEP=pipeline/sync-cloud.test.mjs; CA="tu-choi het-gio chung-chi cat-giua ten-mien khong-ma than-html dau-loi bon-bo-doc chieu-do" ;;
  *) echo "thuan.sh: cần HT115-AC-1, 2, 8 hay 11"; exit 2 ;;
esac
RA="$(mktemp "${TMPDIR:-/tmp}/ht115-thuan.XXXXXX")"
trap 'rm -f "$RA"' EXIT
node --test --test-reporter=spec --test-name-pattern="^$1([/ ]|\$)" "$TEP" 2>&1 | tee "$RA"
[ "${PIPESTATUS[0]}" -eq 0 ] || exit 1
# Mẫu tên không khớp ca nào thì node vẫn thoát 0: danh sách ca viết trước, thiếu ca nào thì đỏ, nêu tên.
THIEU=""
for C in $CA; do /usr/bin/grep -qE "^ *✔ $1/$C:" "$RA" || THIEU="$THIEU $1/$C"; done
[ -z "$THIEU" ] || { echo "thuan.sh: thiếu ca hay ca không đạt:$THIEU"; exit 1; }
/usr/bin/grep -qE '^ℹ skipped 0$' "$RA" || { echo "thuan.sh: có ca bị bỏ qua"; exit 1; }
echo "thuan.sh: $(echo $CA | wc -w | tr -d ' ') ca đạt"
