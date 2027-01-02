#!/usr/bin/env bash
# chay-tat.sh [phần…] — chạy nhiều phép đo trong một lượt khe máy, hai phép một lúc; «nhanh» chạy sau cùng, một mình, vì nó đo thời gian.
# Không có đối số thì chạy đủ mười phần. Phép đỏ không chặn phép sau; thoát khác 0 khi có phép chưa đạt.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[ $# -gt 0 ] || set -- ca mot-don-vi khop vong-doi ngay-ap bao-cao bac-dich ho-so-ap thuoc-cu nhanh
RA=$(mktemp -d); trap 'rm -rf "$RA"' EXIT
mot() { local t0 r=0; t0=$(date +%s); bash _acceptance/noi-can-vao-thang-bac/rang/chay.sh "$1" > "$RA/$1" 2>&1 || r=$?; { echo "== $1: mã $r, $(( $(date +%s) - t0 )) giây"; cat "$RA/$1"; } ; echo "$r" > "$RA/$1.ma"; }
cho=()
for p in "$@"; do [ "$p" = nhanh ] || { mot "$p" & cho+=($!); }; while [ "$(jobs -pr | wc -l)" -ge 2 ]; do sleep 1; done; done
wait
for p in "$@"; do [ "$p" != nhanh ] || mot nhanh; done
hong=0; for p in "$@"; do m=$(cat "$RA/$p.ma"); echo "$p: mã $m"; [ "$m" = 0 ] || hong=1; done
exit $hong
