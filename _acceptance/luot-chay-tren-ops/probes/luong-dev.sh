#!/usr/bin/env bash
# luong-dev.sh — BT6b AC-5 (E14): app chạy `next dev` (cách máy thu mở Ops) thì trình duyệt cũng không nhận tên thô nào của sổ, kể cả qua kênh
# gỡ lỗi. Dùng bản chạy của man.sh trên cụm dùng một lần, dọn khi xong. Thoát 0 sạch · 1 có tên thô hay câu lỗi · 2 không mở được · 3 đo rỗng.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
PB=_acceptance/luot-chay-tren-ops/probes
# E11 dùng cùng bản chạy và có thể đang chạy song song: chờ nó dọn xong, tối đa 15 phút, trước khi giăng bẫy dọn của mình.
ban() { [ -f .acceptance-runs/luot-chay-tren-ops/man/pid ] || lsof -nP -iTCP:3465 -sTCP:LISTEN >/dev/null 2>&1; }
for _ in $(seq 1 180); do ban || break; sleep 5; done
ban && { echo "luong-dev: bản chạy cổng 3465 còn bận sau 15 phút" >&2; exit 2; }
trap 'bash "$PB/man.sh" xoa' EXIT
bash "$PB/man.sh" dung || exit 2
C=$(docker port "$(cat .acceptance-runs/luot-chay-tren-ops/man/container)" 5432 | head -1)
[[ "$C" == 127.0.0.1:* && "$C" != *:5433 ]] || { echo "luong-dev: không đọc được cổng cụm" >&2; exit 2; }
DATABASE_URL="postgres://oneinvest:oneinvest@$C/oneinvest_suite_lco_man" node "$PB/luong-dev.mjs"
