#!/usr/bin/env bash
# HT106 phep-do-nguon-an-chay-lai-duoc — một cửa cho lệnh đo của hồ sơ. con-song chạm DB, chỉ chạy trên M5; ba lệnh kia chỉ đọc tệp.
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/../../.."
case "${1:-}" in
  so-va-tay|con-gia-tri|khai|con-song) exec node "_acceptance/phep-do-nguon-an-chay-lai-duoc/rang/$1.mjs" ;;
  *) echo "dùng: chay.sh so-va-tay|con-gia-tri|khai|con-song" >&2; exit 2 ;;
esac
