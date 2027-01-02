#!/bin/bash
# VHZ6 E3, E4, E5: trọn bộ canh ở HOME, kho mã và PATH giả. Không gọi gateway thật, không tắt gì.
#   bo-canh.sh thieu-khoa | ma-ghep | nhu-cu
set -uo pipefail
exec node --disable-warning=ExperimentalWarning "$(cd "$(dirname "$0")" && pwd)/bo-canh.mjs" "${1:-}"
