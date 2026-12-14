#!/usr/bin/env bash
# dc-ac-1-tach-khoi-bo-chung E5 — chạy executors.test.dc1_thoi_gian_that (lệnh đọc từ config, không chép), in tải máy, rồi chứng gốc.
# --thu-pha: không chạy DB, đưa đầu ra giả cho bộ xét (phải đỏ «gốc sai»).
set -uo pipefail
ROOT=$(cd "$(dirname "$0")/../../.." && pwd); cd "$ROOT"
if [ "${1:-}" = "--thu-pha" ]; then node "$(dirname "$0")/chung-goc.mjs" --thu-pha; exit $?; fi
LENH=$(node -e '
const c=require("fs").readFileSync("_acceptance/config.yaml","utf8");
const k=c.match(/^  test:\n((?:    .*\n|\s*#.*\n|\s*\n)*)/m)[1];
const m=k.match(/^    dc1_thoi_gian_that: "((?:[^"\\]|\\.)*)"/m); if(!m) process.exit(2);
process.stdout.write(JSON.parse("\""+m[1]+"\""));')
[ -n "$LENH" ] || { echo "không đọc được executors.test.dc1_thoi_gian_that" >&2; exit 2; }
echo "# tải máy trước: $(uptime)"
OUT=$(mktemp); trap 'rm -f "$OUT"' EXIT
bash -c "$LENH" >"$OUT" 2>&1; RC=$?
echo "# tải máy sau: $(uptime)"
grep -E '^# DC-AC-1 thời gian thật|^ℹ (tests|pass|fail|skipped)' "$OUT"
[ $RC -eq 0 ] || { echo "executor thoát $RC" >&2; tail -40 "$OUT" >&2; exit 1; }
node "$(dirname "$0")/chung-goc.mjs" <"$OUT"
