#!/usr/bin/env bash
# do-may-thu.sh — GT9 E10 (AC-10): đo trên BẢN CHÉP DB máy thu. db-thu --chay chép oneinvest của máy đang chạy sang DB của
# riêng lượt rồi xoá khi xong — số chỉ có nghĩa khi chạy trên MÁY THU (Mac mini); trên máy khác bản chép không phải dữ liệu thu.
# Chép DB lượt trên máy thu cần khoá s4 của đợt (xin trước, ước ~25′); kết quả ở .acceptance-runs/bai-anh-thanh-tin-s03/.
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../.." && pwd)"
cd "$ROOT"
exec bash db/db-thu.sh oneinvest_suite_gt9m --chay node _acceptance/bai-anh-thanh-tin-s03/probes/do-may-thu.mjs
