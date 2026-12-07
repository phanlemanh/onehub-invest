#!/usr/bin/env bash
# phu-ca.sh — E8 của phieu-doc-lap-theo-gia-tri: bọc phu-ca.mts (TypeScript) để lệnh đo là tệp .sh mà lưới bằng chứng nhận.
# Chỉ đọc DB máy thu (kết nối default_transaction_read_only=on trong phu-ca.mts), không gọi model, không ghi.
set -euo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC"
exec node --import ./agent/node_modules/tsx/dist/esm/index.mjs _acceptance/phieu-doc-lap-theo-gia-tri/probes/phu-ca.mts
