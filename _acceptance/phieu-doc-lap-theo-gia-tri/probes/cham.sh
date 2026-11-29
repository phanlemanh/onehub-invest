#!/usr/bin/env bash
# cham.sh AC-n — phieu-doc-lap-theo-gia-tri (NB13): ca của AC-n xanh trên mã thật (tests N, skipped 0) VÀ mọi đột biến của AC-n
# đỏ với thông điệp ghim. AC-6 cần DB: chạy trên DB của riêng lượt (db/db-thu.sh --chay, chép từ bản mẫu). AC-1…AC-5, AC-7 thuần.
set -euo pipefail
AC="${1:?thiếu mã AC (vd AC-1)}"
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
cd "$GOC"
if [ "$AC" = "AC-6" ]; then
  exec bash db/db-thu.sh oneinvest_suite_nb13 --chay node "$GOC/_acceptance/phieu-doc-lap-theo-gia-tri/probes/dot-bien.mjs" "$AC"
fi
exec node "$GOC/_acceptance/phieu-doc-lap-theo-gia-tri/probes/dot-bien.mjs" "$AC"
