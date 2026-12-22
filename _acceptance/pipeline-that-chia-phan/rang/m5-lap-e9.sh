#!/usr/bin/env bash
# m5-lap-e9.sh — lặp cảnh dừng cả cây của E9 trên M5 (khe giám sát cấp). Đối số: số lần. Đầu ra vào evidence/e9-lap.txt.
set -uo pipefail
GOC="$(cd "$(dirname "$0")/../../.." && pwd)"
RA="$GOC/_acceptance/pipeline-that-chia-phan/evidence/e9-lap.txt"; cd "$GOC"; unset NODE_TEST_CONTEXT
{ echo "sha $(git rev-parse HEAD)"; echo "bam db/db-thu.sh $(shasum -a 256 db/db-thu.sh | cut -d' ' -f1)"; echo "bat_dau $(date -u +%FT%TZ)"; } > "$RA"
node _acceptance/pipeline-that-chia-phan/rang/e9.mjs --lap "${1:?thiếu số lần}" >> "$RA" 2>&1; ma=$?
echo "ket_thuc $(date -u +%FT%TZ) ma $ma" >> "$RA"; tail -3 "$RA"; exit $ma
