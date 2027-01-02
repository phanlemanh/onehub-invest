#!/usr/bin/env bash
# chay-tat.sh [phần…] — chạy nhiều phép đo trong một lượt khe máy, hai phép một lúc; «nhanh» chạy sau cùng, một mình, vì nó đo thời gian.
# «--toi <giây epoch>» đứng đầu: tới giờ ấy thì dừng, phần chưa chạy ghi «chưa chạy». «thuoc-cu:9» chạy tiếp từ lệnh thứ chín (chỉ để thử: chưa đủ mười sáu lệnh thì vẫn đỏ).
# Không có phần nào thì chạy đủ mười phần. Phép đỏ không chặn phép sau; thoát khác 0 khi có phép chưa đạt.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
TOI=""; [ "${1:-}" != --toi ] || { TOI=$2; shift 2; }
[ $# -gt 0 ] || set -- ca mot-don-vi khop vong-doi ngay-ap bao-cao bac-dich ho-so-ap thuoc-cu nhanh
RA=$(mktemp -d); trap 'rm -rf "$RA"' EXIT
# Quá trần thì dừng các tiến trình node của đúng phần ấy; db-thu.sh tự dọn DB rồi trả mã lỗi.
con() { local p; for p in $(pgrep -P "$1"); do echo "$p"; con "$p"; done; }   # cha trước con: dừng con trước thì cha ghi nhầm con là đỏ
canh() { local i; for ((i = 0; i < $2; i += 5)); do sleep 5; kill -0 "$1" 2>/dev/null || return 0; done
  echo "QUÁ TRẦN $2 giây, dừng phần này"; for p in $(con "$1"); do [ "$(basename "$(ps -o comm= -p "$p")")" = node ] && kill "$p"; done; return 0; }
mot() { local t0 r=0 p tran=900; [ "${1%%:*}" != thuoc-cu ] || tran=2700; t0=$(date +%s)
  if [ -n "$TOI" ]; then [ $((TOI - t0)) -gt 20 ] || { echo "== $1: chưa chạy, hết giờ"; echo "chưa chạy" > "$RA/$1.ma"; return; }; [ $((TOI - t0)) -ge $tran ] || tran=$((TOI - t0)); fi
  bash _acceptance/noi-can-vao-thang-bac/rang/chay.sh ${1/:/ } > "$RA/$1" 2>&1 & p=$!; canh "$p" "$tran" >> "$RA/$1" & wait "$p" || r=$?; { echo "== $1: mã $r, $(( $(date +%s) - t0 )) giây"; cat "$RA/$1"; } ; echo "$r" > "$RA/$1.ma"; }
cho=()
for p in "$@"; do [ "$p" = nhanh ] || { mot "$p" & cho+=($!); }; while [ "$(jobs -pr | wc -l)" -ge 2 ]; do sleep 1; done; done
wait
for p in "$@"; do [ "$p" != nhanh ] || mot nhanh; done
hong=0; for p in "$@"; do m=$(cat "$RA/$p.ma"); echo "$p: mã $m"; [ "$m" = 0 ] || hong=1; done
exit $hong
