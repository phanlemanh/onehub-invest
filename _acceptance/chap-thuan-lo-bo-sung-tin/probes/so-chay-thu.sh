#!/usr/bin/env bash
# so-chay-thu.sh — số chạy thử cho tờ áp (ap-may-thu.md), đo trong DB chép của lượt ở M5. Chỉ in số đếm; không gọi model, không chạm DB máy thu.
#   bash db/db-thu.sh oneinvest_suite_nb5so --chay bash _acceptance/chap-thuan-lo-bo-sung-tin/probes/so-chay-thu.sh
set -uo pipefail
cd "$(dirname "$0")/../../.." || exit 2
[[ "${DATABASE_URL:-}" =~ /oneinvest_suite_[a-z0-9_]+$ ]] || { echo "chỉ chạy trong DB của lượt (oneinvest_suite_*)" >&2; exit 2; }
r=0
hoi() { ( cd pipeline && node -e 'const pg = require("pg"), c = new pg.Client({ connectionString: process.env.DATABASE_URL }); (async () => { await c.connect();
  const k = await c.query(process.argv[1].startsWith("@") ? require("fs").readFileSync(process.argv[1].slice(1), "utf8") : process.argv[1]); for (const x of (k.rows ?? [])) console.log("  " + Object.entries(x).map((y) => y.join(" ")).join(" · ")); await c.end(); })().catch((e) => { console.error(e.message); process.exit(1); })' "$1" ); }
echo "== mốc dữ liệu của bản chép (UTC)"; hoi "SELECT to_char(max(captured_at) AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI') AS bai_moi_nhat FROM stg_zalo_posts" || r=1
echo "== sao lưu bốn bảng (đổ ra rồi bỏ, chỉ đo)"; t=$SECONDS
docker exec -e PGPASSWORD=oneinvest one-invest-db pg_dump -U oneinvest -h localhost -d "${DATABASE_URL##*/}" -Fc -t public.review_queue -t public.enrichment_proposals -t public.field_assertions -t public.ops_audit | wc -c | awk '{printf "  %.0f MB\n", $1/1e6}'
[ "${PIPESTATUS[0]}" = 0 ] || r=1; echo "  $((SECONDS - t)) giây"
echo "== migration 195 và 198 trong một giao dịch, áp hai lần"
for _ in 1 2; do t=$SECONDS; { echo 'BEGIN;'; sed -E '/^(BEGIN|COMMIT);$/d' db/migrations/195_lo_bo_sung_tin.sql db/migrations/198_rut_lo_du_can_va_tin_chung.sql; echo 'COMMIT;'; } \
  | docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -U oneinvest -h localhost -d "${DATABASE_URL##*/}" -v ON_ERROR_STOP=1 -q 2>/dev/null || r=1; echo "  $((SECONDS - t)) giây"; done
hoi "SELECT (SELECT count(*) FROM enrichment_shadow_reads) AS doc, (SELECT count(*) FROM enrichment_batches) AS lo, (SELECT count(*) FROM enrichment_batch_rows) AS dong, (SELECT count(*) FROM pg_proc WHERE proname IN ('enrichment_batch_eligibility', 'enrichment_batch_refresh_card', 'enrichment_batch_shared_offers', 'approve_enrichment_batch', 'withdraw_enrichment_batch')) AS ham, (SELECT count(*) FROM pg_proc WHERE proname = 'withdraw_enrichment_batch' AND prosrc LIKE '%tin-chung-con-giu%') AS than_moi" || r=1
echo "== bước 3: số thẻ và lời gọi (không gọi model)"
( cd agent && node --import tsx scripts/cham-bong-bo-sung-tin.ts chay --dem --chi-o bathrooms,bedrooms --kem-khong-neu bathrooms ) || r=1
echo "== bước 5: NB9 chạy thử"; t=$SECONDS
node pipeline/scripts/dong-the-bo-sung-tin.mjs --thu | /usr/bin/grep -vE '^(--|  |SELECT| *(FROM|WHERE|AND|JOIN|LEFT))' | /usr/bin/grep -E '^(thẻ|nhóm|còn)'; [ "${PIPESTATUS[0]}" = 0 ] || r=1
hoi "SELECT count(*) AS the_con_doi_chieu FROM review_queue WHERE status = 'pending' AND item_id LIKE 'enrich:%' AND jsonb_typeof(evidence -> 'doi_chieu') = 'array' AND jsonb_array_length(evidence -> 'doi_chieu') > 0" || r=1
echo "  $((SECONDS - t)) giây"; echo "== lùi cả hai"; hoi "@$PWD/db/migrations/lui/lui-195.sql" || r=1
exit $r
