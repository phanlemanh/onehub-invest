#!/usr/bin/env bash
# lich-nguon-kho AC-4: chạy CLI THẬT (dist/cli.js) trên bản chép dist trong thư mục tạm — snapshots/state
# của bản chép nằm trong thư mục tạm, không chạm snapshots/ của kho. Bộ chạy ego giả thoát theo $FAKE.
set -uo pipefail
GOC="$(git rev-parse --show-toplevel)/collector"
(cd "$GOC" && npm run build >/dev/null 2>&1) || { echo "BUILD LOI"; exit 1; }
T=$(mktemp -d); F=$(mktemp -d); trap 'rm -rf "$T" "$F"' EXIT
cp -R "$GOC/dist" "$T/dist"; cp "$GOC/package.json" "$T/"; ln -s "$GOC/node_modules" "$T/node_modules"
printf '// bo chay gia\n' > "$F/chay-lo.js"
printf '#!/bin/sh\nexit $FAKE\n' > "$F/s07.sh"
printf '#!/bin/sh\nprintf %%s\\\\n %s > "$S16_OUT_JSONL"\nexit $FAKE\n' "'{\"dung\":\"http-403\"}'" > "$F/s16.sh"
chmod +x "$F"/*.sh
chay() { # $1 nguồn, $2 FAKE
  env CONDUCT_WINDOW=off FAKE="$2" S07_STATE_DIR="$F" S07_EGO_CMD="$F/s07.sh" \
      S16_THU_MUC="$F" S16_BASE=https://base-fake S16_COOKIE_NAME=ck-gia S16_EGO_CMD="$F/s16.sh" \
      node "$T/dist/cli.js" collect --city hanoi --source "$1" >/dev/null 2>&1; echo $?; }
fail=0
kiem() { local got; got=$(chay "$1" "$2"); if [ "$got" = "$3" ]; then echo "OK $1 FAKE=$2 → $got"; else echo "SAI $1 FAKE=$2 → $got (đòi $3)"; fail=1; fi; }
kiem s07-danh-muc 0 0
kiem s07-danh-muc 3 0
kiem s07-danh-muc 5 45
kiem s16-thuoc-tinh 5 45
kiem s16-thuoc-tinh 4 40
# S07 mã 0 không để thư mục bản thu nào (kể cả .partial)
n=$(find "$T/snapshots" -path '*s07-danh-muc*' 2>/dev/null | wc -l | tr -d ' ')
if [ "$n" = 0 ]; then echo "OK S07 không để thư mục bản thu"; else echo "SAI S07 để $n thư mục"; fail=1; fi
[ $fail = 0 ] && echo "CLI MA THOAT OK"; exit $fail
