#!/usr/bin/env bash
# cay-doi-chung.sh <thư mục đích> [--nhap] — PL22: dựng cây mã TRƯỚC vòng để làm bên đối chứng của E1–E5.
# Lấy commit main gần nhất mà nhánh đã lấy vào và chưa có mã của hàng này; cây ấy phải đã có HT85 và HT98, thiếu thì thoát 3.
# --nhap: đo nháp khi HT85, HT98 chưa vào main, không đòi hai thứ ấy. Dòng cuối của stdout là sha.
# Thoát 0 xong · 2 gõ sai · 3 không có commit đủ điều kiện.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
DICH="${1:-}"; NHAP="${2:-}"
[ -n "$DICH" ] && [ ! -e "$DICH/pipeline" ] && { [ -z "$NHAP" ] || [ "$NHAP" = --nhap ]; } || { echo "cay-doi-chung: cần <thư mục đích chưa có pipeline/> [--nhap]" >&2; exit 2; }
co() { git cat-file -e "$1:$2" 2>/dev/null; }
SHA=""
for M in $(git rev-list --first-parent --merges -n 60 HEAD); do
  X=$(git rev-parse -q --verify "$M^2") || continue
  co "$X" pipeline/lan-nhanh-s03.mjs && continue
  [ "$NHAP" = --nhap ] || git merge-base --is-ancestor "$X" origin/main || continue # nhánh khác trộn trước không phải main
  SHA=$X; break
done
[ -n "$SHA" ] || { echo "cay-doi-chung: không thấy commit main nào trước mã của hàng này" >&2; exit 3; }
THIEU=""
co "$SHA" scripts/cloud-sync-kieu.mjs || THIEU="$THIEU HT85"
git show "$SHA:pipeline/lib/dvhc.mjs" | /usr/bin/grep -q 'GOI_XA' || THIEU="$THIEU HT98"
if [ -n "$THIEU" ]; then
  [ "$NHAP" = --nhap ] || { echo "cay-doi-chung: $SHA còn thiếu$THIEU — lấy main vào nhánh rồi chạy lại" >&2; exit 3; }
  echo "cay-doi-chung: NHÁP, còn thiếu$THIEU" >&2
fi
mkdir -p "$DICH" && git archive "$SHA" pipeline db/migrations | tar -x -C "$DICH" || exit 2
ln -s "$(cd pipeline/node_modules && pwd -P)" "$DICH/pipeline/node_modules" || exit 2
echo "$SHA"
