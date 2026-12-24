#!/usr/bin/env bash
# PB44 dat-tra-nhom-land — chạy thử mọi ô chạm DB trong một lượt trên M5: năm ô song song, mỗi ô một DB riêng; rồi phép đo dữ liệu thật và phạm vi.
# In bảng mã thoát, và đuôi nhật ký của ô đỏ. Không phải lượt chấm.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
grep -Eq '^(export +)?VAI="?may-phat-trien' "${HAI_MAY_ENV:-$HOME/.config/onehub/hai-may.env}" 2>/dev/null || { echo "dừng: chỉ chạy trên M5"; exit 3; }
C=_acceptance/dat-tra-nhom-land/rang/chay.sh
L=$(mktemp -d); trap 'rm -rf "$L"' EXIT
o() { local t0=$SECONDS; bash $C "$1" >"$L/$1" 2>&1; echo "$? $((SECONDS - t0))" >"$L/$1.ma"; }
for x in api can ma-tran so-tu-vung app; do o $x & done; wait
o so-that; o pham-vi
r=0
for x in api can ma-tran so-tu-vung app so-that pham-vi; do
  read -r ma s <"$L/$x.ma"; echo "== $x: mã $ma, $s s"
  if [ "$ma" = 0 ]; then /usr/bin/grep -E "^(✔ PB44|ℹ (pass|fail|skipped))|PB44|Unimproved Land:|nhóm Land|khoá khác|PHẠM VI|khớp sổ" "$L/$x" | head -25; else r=1; tail -90 "$L/$x"; fi
done
exit $r
