#!/usr/bin/env bash
# do-moc.sh — đo mốc số ca của bốn tệp bằng db-thu-dbv.mjs của MAIN, trên M5, rồi trả tệp về như cũ. In bốn dòng cho probes/moc-ca.txt.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
T=pipeline/scripts/db-thu-dbv.mjs; luu="$(mktemp)"; cp "$T" "$luu"; trap 'cp "$luu" "$T"; rm -f "$luu"' EXIT
git show 61a7f9a6f:"$T" > "$T" || exit 2
bash _acceptance/xoa-db-thu-cho-dong-ket-noi/probes/chay.sh bon-tep | sed 's/^/mốc main: /'
