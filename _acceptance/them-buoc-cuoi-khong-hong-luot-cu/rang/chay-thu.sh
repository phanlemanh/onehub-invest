#!/usr/bin/env bash
# chay-thu.sh [ô…] — chạy thử các ô của BT35 trên M5, hai ô cùng lúc (trần của db-thu.sh). In mã thoát, số giây, và đuôi của ô đỏ. Không phải
# lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
/usr/bin/grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
O=("$@"); [ "$#" -gt 0 ] || O=(luot-sau-mo qua-gio buoc-moi-da-thay log-that pham-vi cau-nhac on-dinh)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
o() { local t0=$SECONDS; bash _acceptance/them-buoc-cuoi-khong-hong-luot-cu/rang/chay.sh "$1" >"$T/$1" 2>&1; echo "$? $((SECONDS - t0))" >"$T/$1.ma"; }
for x in "${O[@]}"; do
  while [ "$(jobs -rp | wc -l)" -ge 2 ]; do sleep 1; done
  o "$x" &
done; wait
r=0
for x in "${O[@]}"; do
  read -r ma s <"$T/$x.ma"; echo "== $x: mã $ma, $s s"
  if [ "$ma" = 0 ]; then /usr/bin/grep -E "^(✔ BT35|ℹ (tests|fail|skipped))|^BT35|bước cuối|giờ chạy|10 phút" "$T/$x" | head -40; else r=1; tail -120 "$T/$x"; fi
done
exit $r
