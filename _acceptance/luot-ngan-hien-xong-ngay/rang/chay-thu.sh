#!/usr/bin/env bash
# chay-thu.sh [ô…] — chạy thử các ô chạm DB của BT33 trên M5, tối đa bốn ô cùng lúc, mỗi ô một cụm PostGIS dùng một lần. In mã thoát, số giây, và
# đuôi nhật ký của ô đỏ. Không phải lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.." || exit 2
grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
C=_acceptance/luot-ngan-hien-xong-ngay/rang/chay.sh
O=("$@"); [ "$#" -gt 0 ] || O=(mot-buoc bon-buoc buoc-la migration chu-man log-that bo-thu-cu)
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
o() { local t0=$SECONDS; bash "$C" "$1" >"$L/$1" 2>&1; echo "$? $((SECONDS - t0))" >"$L/$1.ma"; }
for x in "${O[@]}"; do
  while [ "$(jobs -rp | wc -l)" -ge 4 ]; do sleep 1; done
  o "$x" &
done; wait
r=0
for x in "${O[@]}"; do
  read -r ma s <"$L/$x.ma"; echo "== $x: mã $ma, $s s"
  if [ "$ma" = 0 ]; then /usr/bin/grep -E "^(✔ (BT33|LCO-AC-3)|ℹ (pass|fail|skipped))|^BT33" "$L/$x" | head -30; else r=1; tail -90 "$L/$x"; fi
done
exit $r
