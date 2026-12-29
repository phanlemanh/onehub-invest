#!/usr/bin/env bash
# sau-phep.sh — E1 (AC-1) của HT99: sáu phép phạm vi (1, 2, 3, 5, 7, 10) chạy nguyên lệnh ở hai chỗ: cây đang đứng, và một bản chép tạm có
# thêm một commit chạm collector/ và một plist (giả nhánh của hàng khác). Cả mười hai lượt thoát 0, số tệp đã soát lớn hơn 0, và đầu ra hai
# chỗ trùng nhau. Phép 2 và 7 đọc bảng nguồn của DB máy thu (chỉ đọc): trên Mac mini chỉ chạy khi giữ khoá.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC="$PWD"; T="$(mktemp -d)"; trap 'rm -rf "$T"' EXIT
git clone --quiet --shared "$GOC" "$T/kho" && git -C "$T/kho" checkout --quiet --detach "$(git rev-parse HEAD)" || { echo "PROBE HONG: không chép được kho"; exit 2; }
( cd "$T/kho" && echo x > collector/ht99-hang-khac.ts && echo x > pipeline/cron/com.oneinvest.ht99-hang-khac.plist && git add -A \
  && git -c user.name=ht99 -c user.email=ht99@local.test -c core.hooksPath=/dev/null commit --quiet -m "hang khac" ) || { echo "PROBE HONG: không dựng được nhánh khác"; exit 2; }
A=_acceptance
phep() { case "$1" in
  1) node $A/s01-luat-tuan-ghim-danh-sach/probes/pham-vi.mjs;;
  2) bash $A/s06-dung-som/probes/soat-ten.sh;;
  3) bash $A/s06-thu-duoi-lich-va-chon-snapshot/probes/pham-vi.sh;;
  5) node $A/s06-thu-duoi-snapshot-hong-khong-chan/probes/pham-vi.mjs;;
  7) node $A/sao-luu-ma-hoa-b2/probes/ranh-gioi-luc-gop.mjs;;
  10) node $A/thu-duoi-nhuong-luot-khong-dung-may-that/probes/pham-vi.mjs;; esac; }
for p in 1 2 3 5 7 10; do for c in cay khac; do
  d="$GOC"; [ "$c" = khac ] && d="$T/kho"
  ( cd "$d" && phep "$p" > "$T/$p-$c.out" 2>"$T/$p-$c.err"; echo $? > "$T/$p-$c.ma" ) &
done; done; wait
n=0
for p in 1 2 3 5 7 10; do
  for c in cay khac; do
    ma="$(cat "$T/$p-$c.ma")"; so="$(sed -nE 's/^đã soát ([0-9]+) tệp.*/\1/p; s/^([0-9]+) tệp soát phần thêm.*/\1/p' "$T/$p-$c.out" | head -1)"
    if [ "$ma" = 0 ] && [ "${so:-0}" -gt 0 ]; then echo "đạt phép $p · $c · thoát 0 · $so tệp"
    else echo "HỎNG phép $p · $c · thoát $ma · ${so:-0} tệp"; tail -5 "$T/$p-$c.out" "$T/$p-$c.err"; n=$((n+1)); fi
  done
  if cmp -s "$T/$p-cay.out" "$T/$p-khac.out"; then echo "đạt phép $p · đầu ra hai chỗ trùng nhau"
  else echo "HỎNG phép $p · đầu ra hai chỗ khác nhau"; diff "$T/$p-cay.out" "$T/$p-khac.out" | head -5; n=$((n+1)); fi
done
[ "$n" -eq 0 ] && echo "SAU-PHEP OK" || { echo "SAU-PHEP DO ($n)"; exit 1; }
