#!/usr/bin/env bash
# E10 (AC-10), chạy ở M5: lệnh dựng lại với --thu trên bản chép DB máy thu, phiên chỉ đọc; rồi nạp các dòng nó in vào cụm dùng một lần và mở trang thật.
# Không ghi gì vào bản chép. Giờ các lượt đồng bộ: các dòng «sync xong» rút từ nhật ký của Mac mini, đặt ở ~/.local/share/onehub/den;
# danh sách dừng sớm hơn bản chép DB quá một ngày thì lệnh đo từ chối. Chỉ in số đếm và số phút theo ngày.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
R=_acceptance/bieu-do-vong-phut/rang RA=${BT37_RA:-.acceptance-runs/bieu-do-vong-phut}
NGUON=${BT37_NGUON:-oneinvest_may_thu} LOG=${BT37_LOG:-$HOME/.local/share/onehub/den/bt37-luot-dong-bo.log}
[[ "$NGUON" =~ ^oneinvest_may_thu(_cu)?$ ]] || { echo "E10: nguồn phải là bản chép DB máy thu, có «$NGUON»" >&2; exit 2; }
[ -f "$LOG" ] || { echo "E10: không có danh sách giờ các lượt đồng bộ" >&2; exit 2; }
mkdir -p "$RA"
DUNG="oneinvest:oneinvest@localhost:5433"
URL_NGUON="postgres://$DUNG/$NGUON?options=-c%20default_transaction_read_only%3Don"
t0=$(date +%s)
CLOUD_SYNC_LOG="$LOG" DATABASE_URL="$URL_NGUON" node scripts/vong-phut/do-ngay.mjs --dung-lai 28 --thu > "$RA/e10-dong.jsonl"
echo "lệnh dựng lại chạy thử: $(( $(date +%s) - t0 )) giây, $(wc -l < "$RA/e10-dong.jsonl" | tr -d ' ') dòng"
DATABASE_URL="$URL_NGUON" node "$R/gio-chep.mjs" > "$RA/e10-gio-chep.txt"
echo "giờ chép: $(cat "$RA/e10-gio-chep.txt")"
trang() { bash db/db-thu.sh oneinvest_suite_bt37_e10 --chay-trong node --import ./app/node_modules/tsx/dist/loader.mjs "$R/do-trang.mts" "$1" "$(cat "$RA/e10-gio-chep.txt")"; }
# Chiều đỏ trước: cùng phép đo, DB không có dòng nào thì phải in «0 ngày» và thoát 1.
: > "$RA/e10-trong.jsonl"; r=0
trang "$RA/e10-trong.jsonl" > "$RA/e10-trong.log" 2>&1 || r=$?
if [ "$r" -eq 1 ] && grep -q "^HỎNG .*ít nhất 14: 0 ngày" "$RA/e10-trong.log"; then echo "ĐẠT   chiều đỏ: DB không có dòng nào thì in «0 ngày» và thoát 1"
else echo "HỎNG  chiều đỏ: DB không có dòng nào mà thoát $r"; tail -5 "$RA/e10-trong.log"; exit 1; fi
trang "$RA/e10-dong.jsonl"
