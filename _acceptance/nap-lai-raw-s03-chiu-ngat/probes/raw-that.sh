#!/usr/bin/env bash
# raw-that.sh — ZC25 AC-8: nạp lại bài S03 thật của ngày 22/11 cùng 35 bản bù, bị ngắt nhiều lần, trên bản sao và DB dùng một lần.
# CHỈ ở máy thu, CHỈ khi cây này đang giữ khoá s4, tối đa 25 phút. Chỉ in số đếm. Raw chỉ được đọc; bản sao và DB bị xoá khi xong.
set -uo pipefail
source "$(dirname "$0")/chung.sh"
CHINH="$(dirname "$(cd "$(git rev-parse --git-common-dir)" && pwd -P)")"
node --input-type=module - "$CHINH" "$R" <<'JS' || exit 2
import { existsSync, readFileSync, readdirSync, realpathSync } from "node:fs"; import { join } from "node:path";
const [chinh, cay] = process.argv.slice(2);
const g = join(chinh, ".acceptance-runs");
const khoa = (existsSync(g) ? readdirSync(g) : []).filter((d) => d.startsWith("dieu-phoi-")).map((d) => join(g, d, "khoa", "s4", "chu.json")).filter(existsSync).map((f) => JSON.parse(readFileSync(f, "utf8")));
const cua = khoa.find((k) => existsSync(k.worktree) && realpathSync(k.worktree) === realpathSync(cay));
if (!cua) { console.error("raw-that: cây này không giữ khoá s4 — từ chối"); process.exit(1); }
if (Date.parse(cua.han_thue_den) - Date.now() < 25 * 60_000) { console.error("raw-that: khoá s4 còn dưới 25 phút — xin gia hạn rồi chạy"); process.exit(1); }
JS
lay_cay_cu
RAW_THAT="$CHINH/collector/snapshots" bash db/db-thu.sh oneinvest_suite_zc25_raw --chay-trong node _acceptance/nap-lai-raw-s03-chiu-ngat/probes/raw-that.mjs && dat "bài thật" || hong "bài thật"
exit $FAIL
