#!/usr/bin/env bash
# do-truoc-sua.sh — chiều đỏ-trước-xanh-sau của E5 (HT68 AC-4, lượt sửa S4-r3). Chạy dưới DB lượt:
#   bash db/db-thu.sh oneinvest_suite_ht68 --chay bash _acceptance/nhip-song-db-khong-ghi-cay-kho/rang/do-truoc-sua.sh
# Đặt tạm scripts/lib/ops-local.mjs và pipeline/push-ops-facts.mjs về bản 0788c675c (trước khi sửa records24h), chạy
# pipeline/lib/ops-facts-moc.test.mjs của HEAD, rồi trả hai tệp về HEAD (trap, kể cả khi lỗi). Đạt khi ca push-ops-facts thật
# đỏ đúng ở mốc M1 vì records24h S03 lệch; sau đó chạy lại trên HEAD phải xanh 3/3.
set -uo pipefail
goc="$(git -C "$(dirname "$0")" rev-parse --show-toplevel)"
cd "$goc"
CU=0788c675c9a28bf4e33fbe093a26e57f31bce577
TEP=(scripts/lib/ops-local.mjs pipeline/push-ops-facts.mjs)
tra() { git checkout HEAD -- "${TEP[@]}"; }
trap tra EXIT
for t in "${TEP[@]}"; do git show "${CU}:${t}" > "$t"; done
do_="$(node --test --test-reporter=spec pipeline/lib/ops-facts-moc.test.mjs 2>&1)"; ma_do=$?
tra
xanh="$(node --test --test-reporter=spec pipeline/lib/ops-facts-moc.test.mjs 2>&1)"; ma_xanh=$?
echo "--- bản trước khi sửa (${CU:0:9}): mã ${ma_do}"
grep -E "✔|✖|mốc 2001|actual|expected|s03|ai:" <<<"$do_" | head -30
echo "--- HEAD: mã ${ma_xanh}"
grep -E "✔|✖" <<<"$xanh" | head -10
if [[ $ma_do -ne 0 ]] && grep -q "✖ HT68 AC-4 push-ops-facts thật" <<<"$do_" && grep -q "mốc 2001-03-01T12:00:00.000Z" <<<"$do_" && [[ $ma_xanh -eq 0 ]]; then
  echo "ĐẠT đỏ-trước-xanh-sau: bản cũ đỏ ở mốc M1, HEAD xanh"
else
  echo "LỆCH đỏ-trước-xanh-sau (mã cũ ${ma_do}, mã HEAD ${ma_xanh})"
  exit 1
fi
