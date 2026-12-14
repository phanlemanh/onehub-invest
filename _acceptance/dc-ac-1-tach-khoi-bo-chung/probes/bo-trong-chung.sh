#!/usr/bin/env bash
# dc-ac-1-tach-khoi-bo-chung E2 — vỏ của bo-trong-chung.mjs (chạy npm test thật của app trên DB lượt; ~25′; chấm ở M5).
set -uo pipefail
exec node "$(dirname "$0")/bo-trong-chung.mjs" "$@"
