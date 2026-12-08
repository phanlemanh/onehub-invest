#!/usr/bin/env bash
# Check a running data-api deployment: /health answers 200 with a version, a data route without a key answers 401.
# Usage: bash scripts/kiem-ban-chay.sh <base-url> [expected-version]
#   e.g. bash scripts/kiem-ban-chay.sh https://api.example.com 0.2.0   (expected-version = API_VERSION of src/app.ts)
# Exit 0 = both checks pass; exit 1 = a check failed (message names it); exit 2 = bad usage.
# Read-only: two GET requests, no key, no data written.
set -u
BASE="${1:-}"
if [ -z "$BASE" ]; then echo "kiem-ban-chay: thiếu <base-url>" >&2; exit 2; fi
BASE="${BASE%/}"
CAN="${2:-}"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
loi=0

ma=$(curl -sS -o "$TMP/h" -w '%{http_code}' --max-time 20 "$BASE/health" 2>"$TMP/e") || ma="000"
than=$(cat "$TMP/h" 2>/dev/null)
phienban=$(node -e 'try{const j=JSON.parse(process.argv[1]);if(j.status==="ok"&&typeof j.version==="string"&&j.version)console.log(j.version)}catch{}' "$than")
if [ "$ma" = "200" ] && [ -n "$phienban" ] && [ -n "$CAN" ] && [ "$phienban" != "$CAN" ]; then
  echo "KHÔNG ĐẠT /health: version $phienban, cần $CAN" >&2; loi=1
elif [ "$ma" = "200" ] && [ -n "$phienban" ]; then
  echo "ĐẠT /health: 200, version $phienban${CAN:+ (= $CAN)}"
else
  echo "KHÔNG ĐẠT /health: mã $ma, thân ${than:0:200}$(cat "$TMP/e" 2>/dev/null | head -c 200)" >&2; loi=1
fi

ma=$(curl -sS -o "$TMP/m" -w '%{http_code}' --max-time 20 "$BASE/v1/markets" 2>"$TMP/e") || ma="000"
than=$(cat "$TMP/m" 2>/dev/null)
mabao=$(node -e 'try{console.log(JSON.parse(process.argv[1]).error.code)}catch{}' "$than")
if [ "$ma" = "401" ] && [ "$mabao" = "UNAUTHORIZED" ]; then
  echo "ĐẠT /v1/markets không khoá: 401 UNAUTHORIZED"
else
  echo "KHÔNG ĐẠT /v1/markets không khoá trả $ma ${mabao:-}, cần 401 UNAUTHORIZED" >&2; loi=1
fi
exit $loi
