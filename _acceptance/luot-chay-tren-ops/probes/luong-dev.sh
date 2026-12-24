#!/usr/bin/env bash
# luong-dev.sh — BT6b AC-5 (E14): app chạy `next dev` (cách máy thu mở Ops) thì trình duyệt cũng không nhận tên thô nào của sổ, kể cả qua kênh
# gỡ lỗi. Dùng bản chạy của man.sh trên cụm dùng một lần, dọn khi xong. Thoát 0 sạch · 1 có tên thô hay câu lỗi · 2 không mở được · 3 đo rỗng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
PB=_acceptance/luot-chay-tren-ops/probes
don() { M=$?; bash "$PB/man.sh" xoa || { echo "luong-dev: dọn hỏng" >&2; [ $M -eq 0 ] && M=2; }; exit $M; }
bash "$PB/man.sh" dung dev; M=$?
[ $M -eq 4 ] && exit 2 # E11 đang giữ bản chạy: không dọn của người khác
trap don EXIT
[ $M -eq 0 ] || exit 2
C=$(docker port "$(cat .acceptance-runs/luot-chay-tren-ops/man/container)" 5432 | head -1)
[[ "$C" == 127.0.0.1:* && "$C" != *:5433 ]] || { echo "luong-dev: không đọc được cổng cụm" >&2; exit 2; }
DATABASE_URL="postgres://oneinvest:oneinvest@$C/oneinvest_suite_lco_man" node "$PB/luong-dev.mjs"
