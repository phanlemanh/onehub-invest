#!/usr/bin/env bash
# px1-do.sh — HT98 E10: thước px1_do của PX1 chạy hai lần trên cùng bản chép DB, một từ cây ở f173b6062, một từ cây của vòng; bảng in ra
# phải bằng nhau từng dòng và cùng mã thoát. Mã thoát khác 0 ở cả hai cây là nợ có sẵn của PX1. Thước luôn ROLLBACK. CHỈ ở M5.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "chỉ chạy trên M5" >&2; exit 2; }
T=$(mktemp -d) || exit 2; trap 'rm -rf "$T"' EXIT
mkdir "$T/cu" && git archive f173b6062 pipeline db scripts _acceptance/danh-ba-phuong-xa-toan-quoc | tar -x -C "$T/cu" || exit 2
[ -d pipeline/node_modules ] || { echo "cây chưa có pipeline/node_modules" >&2; exit 2; }
ln -s "$PWD/pipeline/node_modules" "$T/cu/pipeline/node_modules"
cmp -s "$T/cu/pipeline/lib/dvhc.mjs" pipeline/lib/dvhc.mjs && { echo "ĐỎ: hai cây cùng một dvhc.mjs"; exit 1; }
export T GOC_CAY="$PWD"
(cd pipeline && bash ../db/db-thu.sh oneinvest_suite_px1do --chay bash -c '
  for k in cu moi; do [ $k = cu ] && d="$T/cu/pipeline" || d="$GOC_CAY/pipeline"
    s=$(date +%s); (cd "$d" && node scripts/nap-dvhc-do.mjs) >"$T/$k.txt" 2>&1; echo $? >"$T/$k.ma"; echo "cây $k: thoát $(cat "$T/$k.ma"), $(wc -l <"$T/$k.txt") dòng, $(( $(date +%s) - s )) s"; done') || exit 2
/usr/bin/grep -q '^tổng |' "$T/cu.txt" && /usr/bin/grep -q '^tổng |' "$T/moi.txt" || { echo "ĐỎ: thước không in bảng"; tail -5 "$T/cu.txt" "$T/moi.txt"; exit 1; }
/usr/bin/grep -E '^(tin nối|đối chứng code|tổng)' "$T/moi.txt"
if ! diff "$T/cu.txt" "$T/moi.txt" || ! cmp -s "$T/cu.ma" "$T/moi.ma"; then echo "ĐỎ: hai cây in khác nhau"; exit 1; fi
[ "$(cat "$T/moi.ma")" = 0 ] || echo "nợ có sẵn của PX1: thước thoát $(cat "$T/moi.ma") ở cả hai cây"
echo "ĐẠT: hai cây in giống nhau từng dòng"
