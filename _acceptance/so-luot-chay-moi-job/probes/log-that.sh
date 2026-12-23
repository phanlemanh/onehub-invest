#!/usr/bin/env bash
# log-that.sh — BT6 E6 (AC-6): nạp log THẬT của sáu lịch vào cụm PostGIS dùng một lần, so với bộ đếm viết riêng, đo hai trần thời gian.
# Bản chép: SLM_LOG_THAT, mặc định ~/.local/share/onehub/log-bt6 (ngoài kho, vì log mang tên nguồn) — sáu tệp lịch com.oneinvest.*.plist và sáu
# log của chúng, tên tệp giữ nguyên. Thiếu bản chép thì thoát 3, không xanh. Đầu ra chỉ có tên ngắn và số đếm.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
export SLM_LOG_THAT="${SLM_LOG_THAT:-$HOME/.local/share/onehub/log-bt6}"
node _acceptance/so-luot-chay-moi-job/probes/log-that.mjs --soat || exit $?
exec bash db/db-thu.sh oneinvest_suite_slmlog --chay-trong node _acceptance/so-luot-chay-moi-job/probes/log-that.mjs
