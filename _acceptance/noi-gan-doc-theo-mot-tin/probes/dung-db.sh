#!/bin/bash
# dung-db.sh — NG1 E14 (AC-11): DB lượt ba cách dựng đều có offer_registry_link là bảng, trùng view sau bước dựng.
#   (1) db-thu.sh --chay chép từ DB nguồn: khối làm tươi của db-thu.sh chạy sau cấy đổi → 0 lệch; bỏ khối → lệch (chiều đỏ).
#       Giới hạn: trước khi migration áp lên DB máy thu, nguồn chưa có bảng — ca này áp migration lên bản chép rồi chạy ĐÚNG khối
#       làm tươi rút từ db/db-thu.sh, không đo lời gọi trong lượt chép thật.
#   (2) db-thu.sh --chay-trong: DB trống từ migration — migration tự làm tươi lần đầu.
#   (3) dump nguồn chưa có migration mới rồi áp migration (apGanTin).
# Chạm DB: chỉ chạy dưới s4 trên Mac mini hay ở soát M5.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
K="$ROOT/_acceptance/noi-gan-doc-theo-mot-tin/probes/dung-db-kiem.mjs"
rc=0
echo "== ca (1) db-thu.sh --chay + khối làm tươi của db-thu.sh"
bash "$ROOT/db/db-thu.sh" oneinvest_suite_ng1d --chay node "$K" --buoc-db-thu || rc=1
echo "== ca (2) db-thu.sh --chay-trong (DB trống từ migration)"
bash "$ROOT/db/db-thu.sh" oneinvest_suite_ng1t --chay-trong node "$K" || rc=1
echo "== ca (3) dump nguồn chưa có migration mới rồi áp"
bash "$ROOT/db/db-thu.sh" oneinvest_suite_ng1a --chay node "$K" --ap || rc=1
[ "$rc" -eq 0 ] && echo "dung-db: ba ca đạt" || echo "dung-db: có ca FAIL"
exit "$rc"
