#!/usr/bin/env bash
# lich-su.sh — BT7 E4 (AC-4): phát lại luật trên bản chép manifest và log thật, ba pha nhịp, so từng số với bộ đếm viết riêng. Không DB.
# Bản chép: HVB_LICH_SU, mặc định ~/.local/share/onehub/log-bt7 (ngoài kho, chỉ ở Mac mini; dựng bằng chep.mjs). Thiếu thì thoát 3, không xanh.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
exec node _acceptance/hang-viec-chay-bong-s06/probes/lich-su.mjs "${HVB_LICH_SU:-$HOME/.local/share/onehub/log-bt7}"
