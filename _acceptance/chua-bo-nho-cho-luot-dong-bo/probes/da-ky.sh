#!/usr/bin/env bash
# da-ky.sh — HT130 E7c: tám tệp test đã ký về tệp bọc và bộ đẩy còn xanh, số ca không ít hơn commit mốc (khoang.txt) bằng cùng lệnh.
#   bash _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/da-ky.sh        chạy ở M5 hay CI: canh-bao-job.test.mjs nạp sync-cloud.mjs
# Bản mốc chạy trong một bản nhân tạm ngoài kho. Phép quét đường rời máy của truong-nhan-s03-081 chỉ đọc danh sách, không chạy.
# Thoát 0 đạt · 1 có ca đỏ, bị bỏ qua, thiếu ca, hay danh sách bước mất sync-cloud.
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
GOC="$PWD"
unset SUPABASE_MGMT_TOKEN SYNC_SWAP_PASSWORD SYNC_SWAP_URL SYNC_SWAP_HOST SYNC_SWAP_USER CLOUD_SYNC_KIEU CLOUD_SYNC_HEAP_MB CLOUD_SYNC_LOG NODE_OPTIONS
MOC="$(cat _acceptance/chua-bo-nho-cho-luot-dong-bo/probes/khoang.txt)"
TEP="scripts/cloud-sync-nhip.test.mjs scripts/cloud-sync-do.test.mjs scripts/job-exit.test.mjs scripts/cloud-sync-hong.test.mjs scripts/canh-bao-job.test.mjs
  scripts/canh-bao-bang-job.test.mjs pipeline/lam-tuoi-so-du-an.test.mjs"
TEP_DB=pipeline/lam-tuoi-ban-chieu.test.mjs   # cần DB của riêng lượt; ở bản mốc chỉ đếm ca nên không cần
RA="$(mktemp -d "${TMPDIR:-/tmp}/ht130-da-ky.XXXXXX")"
trap 'rm -rf "$RA"' EXIT
MA=0
# Tổng của mọi lượt node trong tệp đầu ra (bản nay chạy hai lượt); không có dòng đếm nào thì rỗng.
dem() { sed -n "s/^ℹ $2 \([0-9][0-9]*\)\$/\1/p" "$1" | awk '{ t += $1 } END { if (NR) print t }'; }

git clone -q --shared --no-checkout --no-tags "$GOC" "$RA/moc" && git -C "$RA/moc" checkout -q --detach "$MOC" || { echo "da-ky: không dựng được bản mốc"; exit 1; }
for m in pipeline app agent collector; do [ -d "$GOC/$m/node_modules" ] && ln -s "$(cd "$GOC/$m/node_modules" && pwd -P)" "$RA/moc/$m/node_modules"; done
node --test --test-reporter=spec $TEP > "$RA/nay" 2>&1 || MA=1
bash db/db-thu.sh oneinvest_suite_ht130k --chay node --test --test-concurrency=1 --test-reporter=spec $TEP_DB >> "$RA/nay" 2>&1 || MA=1
(cd "$RA/moc" && env -u DATABASE_URL node --test --test-reporter=spec $TEP $TEP_DB) > "$RA/cu" 2>&1
NAY="$(dem "$RA/nay" pass)"; CU="$(dem "$RA/cu" tests)"
echo "da-ky: nay $(dem "$RA/nay" tests) ca, $NAY đạt, $(dem "$RA/nay" fail) đỏ, $(dem "$RA/nay" skipped) bỏ qua; commit mốc $CU ca, $(dem "$RA/cu" fail) đỏ"
[ "$MA" = 0 ] || /usr/bin/grep -E '^ *✖' "$RA/nay" | head -20
[ "$(dem "$RA/nay" skipped)" = 0 ] || { echo "ĐỎ có ca bị bỏ qua"; MA=1; }
[ -n "$NAY" ] && [ -n "$CU" ] && [ "$CU" -gt 0 ] && [ "$NAY" -ge "$CU" ] || { echo "ĐỎ số ca đạt ít hơn commit mốc hay không đọc được số đếm"; MA=1; }

# Cùng biểu thức với hàm buocCloudSync() của truong-nhan-s03-081/probes/roi-may.mjs; biểu thức ở đó đổi thì đỏ thay vì so hai thứ khác nhau.
node --input-type=module - <<'JS' || MA=1
import { readFileSync } from "node:fs";
const BIEU = String.raw`/node "\$ROOT\/(pipeline\/[^"]+\.mjs)"/g`;
const loi = [];
if (!readFileSync("_acceptance/truong-nhan-s03-081/probes/roi-may.mjs", "utf8").includes(`matchAll(${BIEU})`)) loi.push("biểu thức đọc bước của roi-may.mjs đã đổi");
const buoc = (chu) => [...chu.matchAll(/node "\$ROOT\/(pipeline\/[^"]+\.mjs)"/g)].map((m) => m[1]);
const chu = readFileSync("scripts/cloud-sync.sh", "utf8");
const ds = buoc(chu);
if (!ds.includes("pipeline/sync-cloud.mjs")) loi.push("phép quét đường rời máy không còn thấy sync-cloud");
if (buoc(chu.replace('node "$ROOT/pipeline/sync-cloud.mjs"', 'node $CO "$ROOT/pipeline/sync-cloud.mjs"')).includes("pipeline/sync-cloud.mjs")) loi.push("chiều đỏ: chèn cờ vào dòng gọi mà phép quét vẫn thấy");
for (const l of loi) console.log(`ĐỎ ${l}`);
console.log(`da-ky: phép quét đường rời máy đọc ${ds.length} bước, ${ds.includes("pipeline/sync-cloud.mjs") ? "có" : "KHÔNG có"} sync-cloud`);
process.exit(loi.length ? 1 : 0);
JS
[ "$MA" = 0 ] && echo "da-ky: đạt" || echo "da-ky: ĐỎ"
exit "$MA"
