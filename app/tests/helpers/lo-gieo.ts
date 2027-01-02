// Dữ liệu bịa cho lô bổ sung tin (NB5), dùng chung cho review-batches.test.tsx và bước trình duyệt của E11 (probes/ui-gieo.mts).
import type pg from "pg"

type C = Pick<pg.Client, "query">
export const SNAP_SQL = "INSERT INTO airbnb_snapshots (snapshot_id, city, source, manifest) VALUES ('nb5-snap', 'vn', 'nb5-thu', '{}') ON CONFLICT DO NOTHING"
export const CAT_CHUYEN_SQL = "INSERT INTO ops_audit (actor, action, detail) VALUES ('test:nb5', 'phat-bieu:cat-chuyen', '{}')"

/**
 * Gieo `n` đề xuất đủ điều kiện của một ô ở phiên bản đọc `ban`, mỗi tin một bài và một thẻ; `ngoai` đề xuất đã có máy đóng, chỉ dùng làm nguồn thẻ cài;
 * `haiO` tin đầu có thêm một đề xuất loại hình còn chờ trên cùng thẻ. Câu trích «3 ngủ», căn cứ «Bài ghi 3 ngủ.».
 */
export async function gieo(c: C, ban: string, n: number, o: { ngoai?: number; haiO?: number; field?: "bedrooms" | "bathrooms" } = {}) {
  const f = o.field ?? "bedrooms", chu = f === "bedrooms" ? "ngủ" : "vệ sinh", v = f === "bedrooms" ? "3" : "2"
  await c.query(
    `INSERT INTO stg_zalo_posts (post_id, snapshot_id, group_name, text, posted_at, captured_at)
     SELECT 'b-' || $1 || '-' || i, 'nb5-snap', 'Nhóm thử', 'Bài thử ' || $1 || '-' || i || '. Bán căn góc ' || $3 || E'\\n  ' || $4 || ', sổ lâu dài, xem nhà giờ hành chính', now(), now() FROM generate_series(1, $2::int) i`,
    [ban, n + (o.ngoai ?? 0), v, chu])
  await c.query(
    `INSERT INTO sale_offer_records (offer_id, kind, first_seen, last_seen, source, price_tier, post_ids, originating_system_key)
     SELECT $1 || '-' || i, 'sale', now(), now(), 'S03', 'P1', ARRAY['b-' || $1 || '-' || i], 'b-' || $1 || '-' || i FROM generate_series(1, $2::int) i`, [ban, n + (o.ngoai ?? 0)])
  await c.query(
    `INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, status, confidence, evidence)
     SELECT 'nb5', $1 || '-' || i, $3, $4, $4, 'e2_llm', 'review', CASE WHEN i <= $2::int THEN 'queued' ELSE 'skipped' END, 0.9, '{"basis": "x"}' FROM generate_series(1, $2::int + $5::int) i`, [ban, n, f, v, o.ngoai ?? 0])
  await c.query(
    `INSERT INTO enrichment_proposals (run_id, offer_id, field, value, value_key, source, route, status, confidence, evidence)
     SELECT 'nb5', $1 || '-' || i, 'property_type', 'apartment', 'apartment', 'e2_llm', 'review', 'queued', 0.9, '{"basis": "x"}' FROM generate_series(1, $2::int) i`, [ban, o.haiO ?? 0])
  await c.query(
    `INSERT INTO enrichment_shadow_reads (run_id, proposal_id, offer_id, field, proposed_value, outcome, quote, basis, model_1, model_2, prompt_version, text_sha256, read_at)
     SELECT 'doc', ep.id, ep.offer_id, ep.field, ep.value, 'khop', ep.value || ' ' || $3, 'Bài ghi ' || ep.value || ' ' || $3 || '.', 'm1', 'm2', $1, encode(sha256(convert_to(p.text, 'UTF8')), 'hex'), now()
       FROM enrichment_proposals ep JOIN stg_zalo_posts p ON p.post_id = 'b-' || ep.offer_id WHERE ep.offer_id LIKE $1 || '-%' AND ep.field = $2`, [ban, f, chu])
  await c.query(
    `INSERT INTO review_queue (item_type, item_id, title, evidence) SELECT 'agent_output', 'enrich:' || $1 || '-' || i, 'x', jsonb_build_object('offer_id', $1 || '-' || i, 'text', 'x') FROM generate_series(1, $2::int) i`, [ban, n])
  await c.query(`UPDATE enrichment_proposals ep SET review_id = rq.id FROM review_queue rq WHERE rq.item_id = 'enrich:' || ep.offer_id AND ep.status = 'queued' AND ep.offer_id LIKE $1 || '-%'`, [ban])
  await c.query(`SELECT enrichment_batch_refresh_card(id) FROM review_queue WHERE item_id LIKE 'enrich:' || $1 || '-%'`, [ban])
}
