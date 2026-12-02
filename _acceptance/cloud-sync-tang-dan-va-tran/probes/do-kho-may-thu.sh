#!/usr/bin/env bash
# HT10 — đo khô lượt trọn + tăng dần trên DB máy thu, ba lượt, in giây từng pha. CHỈ chạy khi giữ khoá s4.
# Phiên DB chỉ đọc (Postgres từ chối mọi lệnh ghi); --kho không gọi cloud, không ghi sổ. In số đếm, không in giá trị.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../../.." && pwd)"
export DATABASE_URL="postgres://oneinvest:oneinvest@localhost:5433/oneinvest?options=-c%20default_transaction_read_only%3Don"
cd "$ROOT/pipeline"
# Không chứng được phiên chỉ đọc thì không chạy.
node --input-type=module -e '
import pg from "pg"; const c = new pg.Client({ connectionString: process.env.DATABASE_URL }); await c.connect();
const ro = (await c.query("SHOW default_transaction_read_only")).rows[0].default_transaction_read_only; await c.end();
if (ro !== "on") { console.error("phiên không chỉ đọc — dừng"); process.exit(2); } console.log("phiên chỉ đọc: on");'
echo "máy $(sysctl -n hw.model 2>/dev/null || hostname -s) · sha $(git -C "$ROOT" rev-parse HEAD) · $(date -u +%FT%TZ)"
for i in 1 2 3; do
  if pgrep -f '^node [^ ]*/sync-cloud\.mjs$' >/dev/null; then cs=co; else cs=khong; fi
  echo "== lượt $i · cloud-sync đang chạy lúc đầu: $cs · tải $(uptime | sed 's/.*averages*: //')"
  out="$(mktemp)"; ma=0; node sync-cloud.mjs --kho --do-toc > "$out" 2>&1 || ma=$?
  grep -E '^(do-toc|DO-TOC|  (offer_registry_link|registry_buildings):)' "$out" || tail -3 "$out"
  rm -f "$out"
  if pgrep -f '^node [^ ]*/sync-cloud\.mjs$' >/dev/null; then cs=co; else cs=khong; fi
  echo "   mã thoát $ma · cloud-sync đang chạy lúc cuối: $cs · tải $(uptime | sed 's/.*averages*: //')"
done
