#!/usr/bin/env bash
# px1-do.sh — HT98 E10: thước px1_do của PX1 chạy ba lần trên cùng bản chép DB: cây ở f173b6062 (cũ), cây của vòng (mới), cây của vòng cấy hàm
# dò trả sai xã (hong). Bảng của cũ và mới phải bằng nhau từng dòng và cùng mã thoát; bảng của cây cấy sai phải khác ở dòng tổng. Mã thoát khác 0 ở cả hai cây là nợ có sẵn của PX1. Thước luôn ROLLBACK. CHỈ ở M5.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL
VAI=$(sed -n 's/^VAI=//p' "$HOME/.config/onehub/hai-may.env" 2>/dev/null | tail -1 | tr -d "\"' ")
[ "$VAI" = may-phat-trien ] || { echo "chỉ chạy trên M5" >&2; exit 2; }
T=$(mktemp -d) || exit 2; trap 'rm -rf "$T"' EXIT
mkdir "$T/cu" "$T/hong"; for x in "cu f173b6062" "hong HEAD"; do git archive "${x#* }" pipeline db scripts _acceptance/danh-ba-phuong-xa-toan-quoc | tar -x -C "$T/${x% *}" || exit 2; done
[ -d pipeline/node_modules ] || { echo "cây chưa có pipeline/node_modules" >&2; exit 2; }
for k in cu hong; do ln -s "$PWD/pipeline/node_modules" "$T/$k/pipeline/node_modules"; done
cmp -s "$T/cu/pipeline/lib/dvhc.mjs" pipeline/lib/dvhc.mjs && { echo "ĐỎ: hai cây cùng một dvhc.mjs"; exit 1; }
cmp -s "$T/cu/pipeline/scripts/nap-dvhc-do.mjs" pipeline/scripts/nap-dvhc-do.mjs || { echo "ĐỎ: thước của PX1 đã bị sửa"; exit 1; }
# Hàm cấy sai: mọi bài có danh sách tên xã cũ đều nhận xã đầu danh sách, như một hàm dò khớp bừa.
node -e 'const fs=require("fs");const p=process.argv[1],s=fs.readFileSync(p,"utf8");const n=s.replace(/(export function matchXaCuCoTienTo\([^)]*\)\s*\{)/,"$1 if (biDanh?.size && text) return biDanh.values().next().value;");if(n===s)process.exit(1);fs.writeFileSync(p,n)' "$T/hong/pipeline/lib/dvhc.mjs" || { echo "ĐỎ: không cấy được hàm sai"; exit 1; }
export T GOC_CAY="$PWD"
(cd pipeline && bash ../db/db-thu.sh oneinvest_suite_px1do --chay bash -c '
  for k in cu moi hong; do [ $k = moi ] && d="$GOC_CAY/pipeline" || d="$T/$k/pipeline"
    s=$(date +%s); (cd "$d" && node scripts/nap-dvhc-do.mjs) >"$T/$k.txt" 2>&1; echo $? >"$T/$k.ma"; echo "cây $k: thoát $(cat "$T/$k.ma"), $(wc -l <"$T/$k.txt") dòng, $(( $(date +%s) - s )) s"; done') || exit 2
for k in cu moi hong; do /usr/bin/grep -q '^tổng |' "$T/$k.txt" || { echo "ĐỎ: thước không in bảng ở cây $k"; tail -5 "$T/$k.txt"; exit 1; }; done
/usr/bin/grep -E '^(tin nối|đối chứng code|tổng)' "$T/moi.txt"
if ! diff "$T/cu.txt" "$T/moi.txt" || ! cmp -s "$T/cu.ma" "$T/moi.ma"; then echo "ĐỎ: hai cây in khác nhau"; exit 1; fi
[ "$(cat "$T/moi.ma")" = 0 ] || echo "nợ có sẵn của PX1: thước thoát $(cat "$T/moi.ma") ở cả hai cây"
tm=$(/usr/bin/grep '^tổng |' "$T/moi.txt"); th=$(/usr/bin/grep '^tổng |' "$T/hong.txt"); echo "cây cấy sai: $th"
[ "$tm" != "$th" ] || { echo "ĐỎ: cấy hàm sai mà dòng tổng không đổi, thước không thấy gì"; exit 1; }
echo "ĐẠT: hai cây in giống nhau từng dòng; cấy hàm trả sai xã thì dòng tổng khác"
