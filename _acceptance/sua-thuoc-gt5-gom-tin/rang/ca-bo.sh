#!/usr/bin/env bash
# HT89 (AC-2, AC-3): chạy TRỌN bộ thước GT5 trên một bản mã, ba luồng song song (tên DB thử của các luồng không trùng nhau).
#   ca-bo.sh main|gt17      nhật ký từng luồng ở .acceptance-runs/sua-thuoc-gt5-gom-tin/<bản>-<giờ>/, cuối lệnh in dòng kết của từng thước
# cong-tac.sh chạy ba lần: riêng với đường chuẩn trước GT5, và bên trong duong-noi.sh, thuoc.sh với đường chuẩn main; hai thước này thoát khác 0 khi nó không xanh.
# Đĩa: đỉnh đo 24/12 là 66 GB (ổ từ 157 xuống 91 GB trống). Dưới 75 GB trống thì không chạy, thoát 2. Từng thước còn tự kiểm chỗ trước mỗi lần chép.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"; cd "$ROOT" || exit 2
BAN="${1:-}"; case "$BAN" in main|gt17) ;; *) echo "cách dùng: ca-bo.sh main|gt17"; exit 2;; esac
TRONG="$(docker exec one-invest-db sh -c 'df -Pk /var/lib/postgresql | tail -1' | awk '{print int($4/1048576)}')"
[ "${TRONG:-0}" -ge 75 ] || { echo "KHÔNG ĐO ĐƯỢC: ổ DB còn ${TRONG:-?} GB, cần 75 GB"; exit 2; }
T=".acceptance-runs/sua-thuoc-gt5-gom-tin/$BAN-$(date -u +%Y%m%dT%H%M%SZ)"; mkdir -p "$T" || exit 2; echo "nhật ký: $T"
L() { bash _acceptance/sua-thuoc-gt5-gom-tin/rang/chay-bo.sh "$BAN" "${@:2}" > "$T/$1.txt" 2>&1; echo $? > "$T/$1.rc"; }
trap 'kill $(jobs -p) 2>/dev/null; wait; exit 130' INT TERM
L 1 ham-gom chay-thu & sleep 20; L 2 duong-noi cong-tac-truoc-gt5 & sleep 20; L 3 thuoc phan-khu dang-bai & wait
/usr/bin/grep -hE "^bản chép|^bản mã|^đường chuẩn:|^vế «công tắc tắt|^KẾT |^XANH|^ĐỎ|^đạt|^phân khu:|^gộp nhầm|^tách nhầm|^so sánh|KHÔNG ĐO" "$T"/[123].txt | cut -c1-400
DU=$(/usr/bin/grep -hc "^KẾT $BAN · [a-z0-9-]*: mã 0" "$T"/[123].txt | awk '{s+=$1} END {print s+0}')
[ "$DU" = 7 ] && [ "$(cat "$T"/[123].rc | sort -u)" = 0 ] && { echo "XANH: ca-bo $BAN 7/7"; exit 0; }
echo "ĐỎ: ca-bo $BAN $DU/7"; /usr/bin/grep -hE "mã [1-9]" "$T"/[123].txt; exit 1
