-- 195_lo_bo_sung_tin.sql — NB5 (chap-thuan-lo-bo-sung-tin): duyệt «Bổ sung tin» theo lô cho hai ô số; soát mẫu, chấp thuận và rút cả lô.
-- Thiết kế: docs/superpowers/specs/2026-12-30-chap-thuan-lo-bo-sung-tin-design.md · ROADMAP §3 mục 61, 63 · hồ sơ _acceptance/chap-thuan-lo-bo-sung-tin/.
-- KHÔNG sync cloud: câu trích bài gốc và mã người duyệt chỉ ở máy thu. Bảng vận hành nội bộ, không phải field tin hay căn (ADR-0011).
-- Điều kiện vào lô ở ĐÚNG một hàm (enrichment_batch_eligibility): màn hiện lô và lúc chấp thuận cùng gọi nó. Hàm chấp thuận gọi apply_enrichment
-- đang chạy (thân 063 hay 066); hàm rút làm cùng việc với revert_enrichment nhưng một lần cho cả lô. Không sửa hai hàm ấy. Áp lại được. Lùi: db/migrations/lui/lui-195.sql.

BEGIN;

-- 1. Kết quả hai lần đọc của lượt chấm bóng NB1, một dòng mỗi đề xuất và phiên bản lời nhắc.
CREATE TABLE IF NOT EXISTS enrichment_shadow_reads (
  proposal_id     bigint NOT NULL,                     -- không khoá ngoại: đối soát đêm xoá hay chuyển đề xuất khi gộp tin (101)
  prompt_version  text NOT NULL,
  run_id          text NOT NULL,
  offer_id        text NOT NULL,
  field           text NOT NULL CONSTRAINT enrichment_shadow_reads_field_check CHECK (field IN ('property_type', 'bedrooms', 'bathrooms', 'street_raw', 'block_raw')),
  proposed_value  text NOT NULL,
  outcome         text NOT NULL CONSTRAINT enrichment_shadow_reads_outcome_check CHECK (outcome IN ('khop', 'bo_trong', 'lech_hai_lan', 'bac_dong_thuan')),
  value_1         text,
  value_2         text,
  quote           text NOT NULL DEFAULT '',
  basis           text NOT NULL DEFAULT '',
  model_1         text NOT NULL,
  model_2         text NOT NULL,
  text_sha256     text NOT NULL CONSTRAINT enrichment_shadow_reads_sha_check CHECK (text_sha256 ~ '^[0-9a-f]{64}$'),
  read_at         timestamptz NOT NULL,
  PRIMARY KEY (proposal_id, prompt_version)
);

-- 2. Lô: mọi đề xuất đủ điều kiện của một ô và một phiên bản đọc.
CREATE TABLE IF NOT EXISTS enrichment_batches (
  batch_id              text PRIMARY KEY CONSTRAINT enrichment_batches_id_check CHECK (batch_id ~ '^[a-z0-9][a-z0-9-]{2,63}$'),
  field                 text NOT NULL CONSTRAINT enrichment_batches_field_check CHECK (field IN ('property_type', 'bedrooms', 'bathrooms', 'street_raw', 'block_raw')),
  prompt_version        text NOT NULL,
  status                text NOT NULL DEFAULT 'pending' CONSTRAINT enrichment_batches_status_check CHECK (status IN ('pending', 'approved', 'returned', 'withdrawn')),
  autonomy_level        smallint NOT NULL DEFAULT 2 CONSTRAINT enrichment_batches_level_check CHECK (autonomy_level = 2),
  round                 smallint NOT NULL DEFAULT 1 CONSTRAINT enrichment_batches_round_check CHECK (round IN (1, 2)),
  sample_only           boolean NOT NULL DEFAULT false,  -- vòng hai còn dưới 75 dòng mới: chỉ ghi dòng vừa soát
  verdict               text CONSTRAINT enrichment_batches_verdict_check CHECK (verdict IN ('pass', 'again', 'returned')),
  sample_size           integer NOT NULL,
  seeded_count          integer NOT NULL,
  wrong_count           integer,
  seeded_caught         integer,
  reviewed_pages        integer[] NOT NULL DEFAULT '{}',
  models                text[] NOT NULL DEFAULT '{}',
  properties            jsonb NOT NULL DEFAULT '[]'::jsonb,  -- ba ô của các căn liên quan, trước và sau khi chấp thuận
  opened_by             text NOT NULL,                       -- users.id
  opened_at             timestamptz NOT NULL DEFAULT now(),
  closed_by             text,
  closed_at             timestamptz,
  decided_by            text,
  decided_at            timestamptz,
  withdrawn_by          text,
  withdrawn_at          timestamptz,
  withdraw_reason_kind  text CONSTRAINT enrichment_batches_reason_check CHECK (withdraw_reason_kind IN ('wrong', 'other')),
  withdraw_note         text,
  CONSTRAINT enrichment_batches_closed_check CHECK ((closed_at IS NULL) = (verdict IS NULL) AND (closed_at IS NULL) = (closed_by IS NULL)),
  CONSTRAINT enrichment_batches_decided_check CHECK ((status = 'pending') = (decided_at IS NULL) AND (decided_at IS NULL) = (decided_by IS NULL)),
  CONSTRAINT enrichment_batches_withdrawn_check CHECK ((status = 'withdrawn') = (withdrawn_at IS NOT NULL) AND (withdrawn_at IS NULL) = (withdrawn_by IS NULL)
    AND (withdrawn_at IS NULL) = (withdraw_reason_kind IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS enrichment_batches_pending_uq ON enrichment_batches (field, prompt_version) WHERE status = 'pending';

-- 3. Dòng của lô. Mỗi đề xuất một dòng thật; round rỗng là chưa lên màn. Thẻ cài là dòng thêm, mang mã đề xuất làm nguồn của nó.
CREATE TABLE IF NOT EXISTS enrichment_batch_rows (
  row_id         bigserial PRIMARY KEY,
  batch_id       text NOT NULL REFERENCES enrichment_batches (batch_id),
  proposal_id    bigint NOT NULL,                      -- không khoá ngoại, như trên
  offer_id       text NOT NULL,
  post_ids       text[] NOT NULL DEFAULT '{}',
  value          text NOT NULL,                        -- giá trị đề xuất
  is_seeded      boolean NOT NULL DEFAULT false,
  round          smallint,                             -- vòng đã lên màn
  n              integer,                              -- số dòng trên màn ở vòng ấy
  seed_round     smallint,                             -- dòng thật đã làm nguồn thẻ cài ở vòng nào
  shown_value    text NOT NULL,
  quote          text NOT NULL DEFAULT '',
  basis          text NOT NULL DEFAULT '',
  flagged_by     text,
  flagged_at     timestamptz,
  result         text CONSTRAINT enrichment_batch_rows_result_check CHECK (result IN ('fact', 'model', 'wrong', 'left', 'skipped')),
  result_reason  text,
  kept_reason    text,                                 -- rút lô mà không trả được dòng này, vì sao
  review_id      bigint,
  before         jsonb,                                -- {proposal, card} ngay trước khi ghi
  after          jsonb,                                -- {proposal, card} ngay sau khi ghi
  CONSTRAINT enrichment_batch_rows_shown_check CHECK ((round IS NULL) = (n IS NULL)),
  CONSTRAINT enrichment_batch_rows_seeded_check CHECK (NOT is_seeded OR (round IS NOT NULL AND result IS NULL)),
  CONSTRAINT enrichment_batch_rows_flag_check CHECK ((flagged_by IS NULL) = (flagged_at IS NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS enrichment_batch_rows_n_uq ON enrichment_batch_rows (batch_id, round, n);
CREATE UNIQUE INDEX IF NOT EXISTS enrichment_batch_rows_proposal_uq ON enrichment_batch_rows (batch_id, proposal_id) WHERE NOT is_seeded;

-- 4. Điều kiện vào lô. Một dòng cho mỗi đề xuất đang chờ của ô (queued, tin còn rao); reason rỗng là đủ điều kiện, không thì lý do ĐẦU TIÊN theo thứ tự
-- cố định. Ô đã ký nấc 2, số đo và ô đóng vì rút do sai xét ở app (autonomy-levels.ts), ngoài hàm này.
-- `SET jit = off` vừa bỏ 0,8 giây biên dịch mỗi lần gọi, vừa giữ hàm không bị gộp vào câu gọi: gộp vào rồi nối với dòng của lô thì cả hàm chạy lại cho
-- từng dòng (đo 02/01: lô 100 mất 31 giây).
CREATE OR REPLACE FUNCTION enrichment_batch_eligibility(p_field text)
RETURNS TABLE (proposal_id bigint, offer_id text, post_ids text[], value text, prompt_version text, reason text)
LANGUAGE sql STABLE SET jit = off AS $$
  WITH q AS MATERIALIZED (
    SELECT ep.id, ep.offer_id, o.source, o.post_ids, ep.value, assertion_value_key(ep.value) AS vk,
           offer_subject_keys(o.source, o.originating_system_key, o.post_ids) AS subj,
           CASE p_field WHEN 'bedrooms' THEN o.bedrooms::text WHEN 'bathrooms' THEN o.bathrooms::text WHEN 'street_raw' THEN o.street_raw
                        WHEN 'block_raw' THEN o.block_raw WHEN 'property_type' THEN nullif(o.property_type, 'unknown') END AS cur
      FROM enrichment_proposals ep JOIN sale_offers o ON o.offer_id = ep.offer_id
     WHERE ep.status = 'queued' AND ep.field = p_field
  ), rd AS (   -- mỗi đề xuất thuộc đúng một phiên bản đọc: lần đọc mới nhất
    SELECT DISTINCT ON (r.proposal_id) r.proposal_id, r.prompt_version, r.outcome, r.text_sha256, r.proposed_value
      FROM enrichment_shadow_reads r WHERE r.proposal_id IN (SELECT id FROM q)
     ORDER BY r.proposal_id, r.read_at DESC, r.prompt_version DESC
  ), bai AS (  -- cùng bài với câu đọc thẻ của NB1 (agent/src/enrich/cham-bong/doc-db.ts)
    SELECT q.id, encode(sha256(convert_to(b.text, 'UTF8')), 'hex') AS sha
      FROM q CROSS JOIN LATERAL (SELECT s.text FROM stg_zalo_posts s WHERE s.post_id = ANY (q.post_ids)
                                  ORDER BY s.captured_at DESC NULLS LAST, s.post_id LIMIT 1) b
  ), qk AS MATERIALIZED (
    SELECT q.id, q.offer_id, k FROM q CROSS JOIN LATERAL unnest(q.subj) k
  ), rk AS MATERIALIZED (   -- tin (kể cả đã nghỉ) chung chủ thể, cùng định nghĩa với offers_chung_chu_the, tính một lần cho cả tập
    SELECT r.offer_id, k FROM sale_offer_records r CROSS JOIN LATERAL unnest(offer_subject_keys(r.source, r.originating_system_key, r.post_ids)) k
     WHERE r.source IN (SELECT source FROM q) AND k IN (SELECT qk.k FROM qk)
  ), nb AS MATERIALIZED (
    SELECT DISTINCT qk.id, qk.offer_id, rk.offer_id AS other FROM qk JOIN rk ON rk.k = qk.k
  ), chung_co AS (
    SELECT DISTINCT nb.id FROM nb JOIN sale_offer_records r ON r.offer_id = nb.other
     WHERE nb.other <> nb.offer_id
       AND CASE p_field WHEN 'bedrooms' THEN r.bedrooms::text WHEN 'bathrooms' THEN r.bathrooms::text WHEN 'street_raw' THEN r.street_raw
                        WHEN 'block_raw' THEN r.block_raw WHEN 'property_type' THEN nullif(r.property_type, 'unknown') END IS NOT NULL
  ), khac_the AS (
    SELECT DISTINCT a.id FROM q a JOIN q b ON b.offer_id = a.offer_id AND b.vk <> a.vk
  ), khac_chung AS (   -- kể cả hai tin không chung bài nhưng cùng chung với một tin thứ ba
    SELECT DISTINCT a.id FROM nb a JOIN nb b ON b.other = a.other AND b.offer_id <> a.offer_id
      JOIN q qa ON qa.id = a.id JOIN q qb ON qb.id = b.id WHERE qa.vk <> qb.vk
  ), su AS (   -- lịch sử trong các lô, khớp theo bài: đối soát đêm có thể đổi mã đề xuất
    SELECT q.id,
           bool_or(r.flagged_at IS NOT NULL AND (r.round < b.round OR b.closed_at IS NOT NULL)) AS sai,
           bool_or(b.status = 'returned' AND b.prompt_version = rd.prompt_version) AS tra,
           bool_or(b.status = 'withdrawn' AND b.prompt_version = rd.prompt_version) AS rut,
           bool_or(b.status = 'approved' AND b.prompt_version = rd.prompt_version AND (r.round IS NOT NULL OR r.seed_round IS NOT NULL OR r.result = 'left')
                   AND coalesce(r.result, '') NOT IN ('fact', 'model')) AS da_soat
      FROM q JOIN enrichment_batch_rows r ON (r.post_ids && q.post_ids OR r.offer_id = q.offer_id) AND assertion_value_key(r.value) = q.vk AND NOT r.is_seeded
      JOIN enrichment_batches b ON b.batch_id = r.batch_id AND b.field = p_field
      LEFT JOIN rd ON rd.proposal_id = q.id
     GROUP BY q.id
  ), bac AS (   -- người đã bác đúng giá trị ấy ở thẻ từng dòng
    SELECT DISTINCT q.id FROM q
      JOIN enrichment_proposals x ON x.field = p_field AND x.status = 'rejected' AND x.decided_by LIKE 'hitl:%' AND assertion_value_key(x.value) = q.vk
      JOIN sale_offer_records xo ON xo.offer_id = x.offer_id AND (xo.post_ids && q.post_ids OR xo.offer_id = q.offer_id)
  )
  SELECT q.id, q.offer_id, q.post_ids, q.value, rd.prompt_version,
         CASE WHEN rd.proposal_id IS NULL OR assertion_value_key(rd.proposed_value) <> q.vk THEN 'chua-doc'
              WHEN bai.sha IS DISTINCT FROM rd.text_sha256 THEN 'bai-doi-chu'
              WHEN rd.outcome = 'bo_trong' THEN 'bo-trong'
              WHEN rd.outcome = 'lech_hai_lan' THEN 'lech-hai-lan'
              WHEN rd.outcome = 'bac_dong_thuan' THEN 'bac-dong-thuan'
              WHEN q.cur IS NOT NULL THEN 'tin-da-co-gia-tri'
              WHEN chung_co.id IS NOT NULL THEN 'tin-chung-bai-da-co-gia-tri'
              WHEN khac_the.id IS NOT NULL THEN 'gia-tri-khac-tren-the'
              WHEN khac_chung.id IS NOT NULL THEN 'gia-tri-khac-tin-chung-bai'
              WHEN coalesce(su.sai, false) OR bac.id IS NOT NULL THEN 'tung-bi-danh-sai'
              WHEN su.tra THEN 'tung-o-lo-tra'
              WHEN su.rut THEN 'tung-o-lo-rut'
              WHEN su.da_soat THEN 'da-soat-khong-ghi'
         END
    FROM q LEFT JOIN rd ON rd.proposal_id = q.id LEFT JOIN bai ON bai.id = q.id LEFT JOIN chung_co ON chung_co.id = q.id
    LEFT JOIN khac_the ON khac_the.id = q.id LEFT JOIN khac_chung ON khac_chung.id = q.id LEFT JOIN su ON su.id = q.id LEFT JOIN bac ON bac.id = q.id
   ORDER BY q.id
$$;

-- 5. Dựng lại phần đề xuất của một thẻ đang chờ từ các đề xuất còn chờ của nó, cùng khuôn syncReview (agent/src/enrich/run.ts). Đối chiếu giữ nguyên.
CREATE OR REPLACE FUNCTION enrichment_batch_refresh_card(p_card bigint)
RETURNS void LANGUAGE sql AS $$
  WITH f AS (
    SELECT coalesce(jsonb_agg(jsonb_build_object('proposal_id', x.id, 'field', x.field, 'value', x.value, 'confidence', x.confidence, 'source', x.source, 'basis', x.evidence ->> 'basis')
                              || CASE WHEN x.so > 1 THEN '{"conflict": true}'::jsonb ELSE '{}'::jsonb END ORDER BY x.id), '[]'::jsonb) AS ds,
           count(*) AS so, max(x.confidence) AS tin
      FROM (SELECT ep.*, count(*) OVER (PARTITION BY ep.field) AS so FROM enrichment_proposals ep WHERE ep.review_id = p_card AND ep.status = 'queued') x
  )
  UPDATE review_queue rq SET
    evidence = jsonb_set(rq.evidence, '{fields}', f.ds), ai_confidence = f.tin,
    title = 'Bổ sung dữ liệu: ' || substr(rq.item_id, 8) || ' ('
            || f.so + CASE WHEN jsonb_typeof(rq.evidence -> 'doi_chieu') = 'array' THEN jsonb_array_length(rq.evidence -> 'doi_chieu') ELSE 0 END || ' trường)'
    FROM f WHERE rq.id = p_card AND rq.status = 'pending'
$$;

-- Tin chung bài với từng tin đã cho (gồm chính nó), cùng định nghĩa với offers_chung_chu_the nhưng nối băm: 200 tin có 6.400 khoá, so mảng với trọn bảng tin
-- mất 23 giây (đo 02/01).
CREATE OR REPLACE FUNCTION enrichment_batch_shared_offers(p_offers text[])
RETURNS TABLE (offer_id text, other text) LANGUAGE sql STABLE SET jit = off AS $$
  WITH qk AS MATERIALIZED (
    SELECT o.offer_id, o.source, k FROM sale_offer_records o CROSS JOIN LATERAL unnest(offer_subject_keys(o.source, o.originating_system_key, o.post_ids)) k WHERE o.offer_id = ANY (p_offers)
  ), rk AS MATERIALIZED (
    SELECT r.offer_id, k FROM sale_offer_records r CROSS JOIN LATERAL unnest(offer_subject_keys(r.source, r.originating_system_key, r.post_ids)) k
     WHERE r.source IN (SELECT source FROM qk) AND k IN (SELECT qk.k FROM qk)
  )
  SELECT DISTINCT qk.offer_id, rk.offer_id FROM qk JOIN rk ON rk.k = qk.k ORDER BY 1, 2
$$;

-- 6. Chấp thuận: xét lại từng dòng dưới khoá, ghi dòng đã soát ở vòng đạt bằng bậc người, dòng chưa lên màn hay của vòng soát hụt bằng bậc model.
CREATE OR REPLACE FUNCTION approve_enrichment_batch(p_batch text, p_user text)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  b         enrichment_batches;
  v_field   text;
  v_offers  text[];
  v_props   bigint[];
  v_hong    bigint[];
  v_the     bigint;
  v_dong    integer := 0;
BEGIN
  IF p_user IS NULL OR btrim(p_user) = '' THEN RAISE EXCEPTION 'approve_enrichment_batch: thiếu người chấp thuận'; END IF;
  SELECT field INTO v_field FROM enrichment_batches WHERE batch_id = p_batch;
  IF NOT FOUND THEN RAISE EXCEPTION 'approve_enrichment_batch: không có lô %', p_batch USING ERRCODE = 'no_data_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('enrichment_batch'), hashtext(v_field));
  SELECT * INTO b FROM enrichment_batches WHERE batch_id = p_batch FOR UPDATE;
  IF b.status <> 'pending' OR b.verdict IS DISTINCT FROM 'pass' THEN
    RAISE EXCEPTION 'approve_enrichment_batch: lô % chưa đạt hay đã quyết (%, %)', p_batch, b.status, coalesce(b.verdict, 'chưa chốt') USING ERRCODE = 'object_not_in_prerequisite_state';
  END IF;

  -- Khoá trước mọi dòng sẽ chạm, không chờ: đối soát đêm đi tin → đề xuất → thẻ, chờ nhau là khoá vòng.
  PERFORM 1 FROM review_queue WHERE id IN (SELECT ep.review_id FROM enrichment_batch_rows r JOIN enrichment_proposals ep ON ep.id = r.proposal_id WHERE r.batch_id = p_batch) ORDER BY id FOR UPDATE NOWAIT;
  PERFORM 1 FROM enrichment_proposals WHERE field = v_field AND offer_id IN (SELECT ep.offer_id FROM enrichment_batch_rows r JOIN enrichment_proposals ep ON ep.id = r.proposal_id WHERE r.batch_id = p_batch AND NOT r.is_seeded)
   ORDER BY id FOR UPDATE NOWAIT;
  UPDATE enrichment_batch_rows r SET offer_id = ep.offer_id, post_ids = coalesce(o.post_ids, '{}'), review_id = ep.review_id
    FROM enrichment_proposals ep JOIN sale_offer_records o ON o.offer_id = ep.offer_id
   WHERE r.batch_id = p_batch AND NOT r.is_seeded AND ep.id = r.proposal_id;
  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_offers FROM (
    SELECT r.offer_id AS x FROM enrichment_batch_rows r WHERE r.batch_id = p_batch AND NOT r.is_seeded
    UNION SELECT s.other FROM enrichment_batch_shared_offers(ARRAY(SELECT r.offer_id FROM enrichment_batch_rows r WHERE r.batch_id = p_batch AND NOT r.is_seeded)) s) t;
  PERFORM 1 FROM sale_offer_records WHERE offer_id = ANY (v_offers) ORDER BY offer_id FOR UPDATE NOWAIT;
  SELECT coalesce(array_agg(DISTINCT property_id), '{}') INTO v_props FROM property_offers WHERE offer_id = ANY (v_offers);
  PERFORM 1 FROM properties WHERE id = ANY (v_props) ORDER BY id FOR UPDATE NOWAIT;

  -- Xét lại một lần cho cả lô, TRƯỚC khi ghi: hai tin chung bài cùng trong lô không làm nhau thành «tin đã có giá trị».
  UPDATE enrichment_batch_rows r SET result = k.kq, result_reason = k.ly_do
    FROM (SELECT x.row_id,
                 CASE WHEN x.flagged_at IS NOT NULL THEN 'wrong'
                      WHEN b.sample_only AND x.round IS DISTINCT FROM b.round THEN 'left'
                      WHEN t.ly_do IS NOT NULL THEN 'skipped'
                      WHEN x.round = b.round THEN 'fact' ELSE 'model' END AS kq,
                 CASE WHEN x.flagged_at IS NOT NULL THEN 'tung-bi-danh-sai'
                      WHEN b.sample_only AND x.round IS DISTINCT FROM b.round THEN 'da-soat-khong-ghi'
                      ELSE t.ly_do END AS ly_do
            FROM enrichment_batch_rows x
            LEFT JOIN enrichment_proposals ep ON ep.id = x.proposal_id
            LEFT JOIN enrichment_batch_eligibility(v_field) e ON e.proposal_id = x.proposal_id
            CROSS JOIN LATERAL (SELECT CASE WHEN ep.id IS NULL THEN 'da-gop' WHEN ep.status <> 'queued' THEN 'da-quyet' WHEN e.proposal_id IS NULL THEN 'tin-da-nghi'
                                            WHEN e.reason IS NOT NULL THEN e.reason WHEN e.prompt_version <> b.prompt_version THEN 'da-doc-ban-moi' END AS ly_do) t
           WHERE x.batch_id = p_batch AND NOT x.is_seeded) k
   WHERE r.row_id = k.row_id;

  UPDATE enrichment_batch_rows r SET before = jsonb_build_object('proposal', to_jsonb(ep), 'card', to_jsonb(rq))
    FROM enrichment_proposals ep LEFT JOIN review_queue rq ON rq.id = ep.review_id
   WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND ep.id = r.proposal_id;
  UPDATE enrichment_batches SET properties = coalesce((
      SELECT jsonb_agg(jsonb_build_object('id', p.id, 'before', jsonb_build_object('bedrooms', p.bedrooms, 'bathrooms', p.bathrooms, 'street', p.street)) ORDER BY p.id)
        FROM properties p WHERE p.id = ANY (v_props)), '[]'::jsonb) WHERE batch_id = p_batch;

  -- Đề xuất từng hoàn tác còn mang decided_by của người: hàm ghi sẽ xếp bậc người dù không ai soát. Xoá dấu cũ ở đúng dòng sắp ghi.
  UPDATE enrichment_proposals SET decided_by = NULL WHERE id IN (SELECT proposal_id FROM enrichment_batch_rows WHERE batch_id = p_batch AND result IN ('fact', 'model'));
  PERFORM apply_enrichment(ARRAY(SELECT proposal_id FROM enrichment_batch_rows WHERE batch_id = p_batch AND result = 'fact' ORDER BY proposal_id), 'hitl:' || p_user);
  PERFORM apply_enrichment(ARRAY(SELECT proposal_id FROM enrichment_batch_rows WHERE batch_id = p_batch AND result = 'model' ORDER BY proposal_id), 'lo:' || p_batch);

  -- Giá trị không lên được tin: không để lại phát biểu nào, đề xuất trở lại như trước.
  SELECT coalesce(array_agg(r.proposal_id), '{}') INTO v_hong FROM enrichment_batch_rows r JOIN enrichment_proposals ep ON ep.id = r.proposal_id
   WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND ep.status <> 'applied';
  IF cardinality(v_hong) > 0 THEN
    UPDATE field_assertions SET retracted_at = clock_timestamp(), retract_reason = 'lo-bo-qua:' || p_batch
     WHERE retracted_at IS NULL AND evidence ? 'proposal_id' AND evidence ->> 'proposal_id' = ANY (v_hong::text[]);
    PERFORM resolve_offer_fields(v_offers);
    UPDATE enrichment_proposals ep SET status = c.status, decided_by = c.decided_by, applied_at = c.applied_at
      FROM enrichment_batch_rows r CROSS JOIN LATERAL jsonb_populate_record(NULL::enrichment_proposals, r.before -> 'proposal') c
     WHERE r.batch_id = p_batch AND NOT r.is_seeded AND r.proposal_id = ANY (v_hong) AND ep.id = r.proposal_id;
    UPDATE enrichment_batch_rows SET result = 'skipped', result_reason = 'tin-giu-gia-tri-khac', before = NULL WHERE batch_id = p_batch AND NOT is_seeded AND proposal_id = ANY (v_hong);
  END IF;

  -- Thẻ: hết đề xuất chờ và hết đối chiếu thì đóng, còn thì dựng lại phần còn chờ. Thẻ «Để sau» hay đã quyết không bị đụng.
  FOR v_the IN SELECT DISTINCT r.review_id FROM enrichment_batch_rows r JOIN review_queue rq ON rq.id = r.review_id
                WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND rq.status = 'pending' ORDER BY 1 LOOP
    UPDATE review_queue SET status = 'approved', decided_at = now(), decision_note = 'Chấp thuận theo lô ' || p_batch,
           decided_by = CASE WHEN EXISTS (SELECT 1 FROM enrichment_batch_rows r WHERE r.batch_id = p_batch AND r.review_id = v_the AND r.result = 'fact') THEN p_user ELSE 'lo:' || p_batch END
     WHERE id = v_the AND NOT EXISTS (SELECT 1 FROM enrichment_proposals ep WHERE ep.review_id = v_the AND ep.status = 'queued')
       AND coalesce(evidence -> 'doi_chieu', '[]'::jsonb) IN ('[]'::jsonb, 'null'::jsonb);
    IF FOUND THEN v_dong := v_dong + 1; ELSE PERFORM enrichment_batch_refresh_card(v_the); END IF;
  END LOOP;

  UPDATE enrichment_batch_rows r SET after = jsonb_build_object('proposal', to_jsonb(ep), 'card', to_jsonb(rq))
    FROM enrichment_proposals ep LEFT JOIN review_queue rq ON rq.id = ep.review_id
   WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND ep.id = r.proposal_id;
  UPDATE enrichment_batches SET status = 'approved', decided_by = p_user, decided_at = now(), properties = coalesce((
      SELECT jsonb_agg(x || jsonb_build_object('after', jsonb_build_object('bedrooms', p.bedrooms, 'bathrooms', p.bathrooms, 'street', p.street)) ORDER BY p.id)
        FROM jsonb_array_elements(properties) x JOIN properties p ON p.id = (x ->> 'id')::bigint), '[]'::jsonb)
   WHERE batch_id = p_batch;
  RETURN (SELECT jsonb_build_object('written_fact', count(*) FILTER (WHERE result = 'fact'), 'written_observed', count(*) FILTER (WHERE result = 'model'),
                                    'left_wrong', count(*) FILTER (WHERE result = 'wrong'), 'left_unreviewed', count(*) FILTER (WHERE result = 'left'),
                                    'skipped', coalesce(jsonb_agg(jsonb_build_object('proposal_id', proposal_id, 'reason', result_reason) ORDER BY proposal_id) FILTER (WHERE result = 'skipped'), '[]'::jsonb),
                                    'cards_closed', v_dong)
            FROM enrichment_batch_rows WHERE batch_id = p_batch AND NOT is_seeded);
END $$;

-- 7. Rút: trả đề xuất, thẻ, ô của căn về đúng ảnh chụp trước khi chấp thuận. Cột của tin chỉ do resolve_offer_fields dựng lại. Dòng đã có việc làm sau
-- đó thì không đè, liệt ở kept.
CREATE OR REPLACE FUNCTION withdraw_enrichment_batch(p_batch text, p_user text, p_kind text, p_note text)
RETURNS jsonb LANGUAGE plpgsql AS $$
DECLARE
  b          enrichment_batches;
  v_field    text;
  v_offers   text[];
  v_sach     bigint[];
  v_ly       text := p_kind || ': ' || coalesce(nullif(btrim(p_note), ''), 'rút lô ' || p_batch);
  v_can      jsonb;      -- ba ô của căn ngay trước khi gỡ
  t          record;
  tr         review_queue;
  sa         review_queue;
  nay        review_queue;
  v_dich     bigint;
  v_dung     integer := 0;
BEGIN
  IF p_user IS NULL OR btrim(p_user) = '' THEN RAISE EXCEPTION 'withdraw_enrichment_batch: thiếu người rút'; END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('wrong', 'other') THEN RAISE EXCEPTION 'withdraw_enrichment_batch: lý do phải là wrong hoặc other'; END IF;
  SELECT field INTO v_field FROM enrichment_batches WHERE batch_id = p_batch;
  IF NOT FOUND THEN RAISE EXCEPTION 'withdraw_enrichment_batch: không có lô %', p_batch USING ERRCODE = 'no_data_found'; END IF;
  PERFORM pg_advisory_xact_lock(hashtext('enrichment_batch'), hashtext(v_field));
  SELECT * INTO b FROM enrichment_batches WHERE batch_id = p_batch FOR UPDATE;
  IF b.status = 'withdrawn' THEN RETURN jsonb_build_object('restored', 0, 'kept', '[]'::jsonb, 'cards_rebuilt', 0, 'already', true); END IF;
  IF b.status <> 'approved' THEN
    RAISE EXCEPTION 'withdraw_enrichment_batch: lô % chưa chấp thuận (%)', p_batch, b.status USING ERRCODE = 'object_not_in_prerequisite_state';
  END IF;

  SELECT coalesce(array_agg(DISTINCT x), '{}') INTO v_offers FROM (
    SELECT coalesce(ep.offer_id, r.offer_id) AS x FROM enrichment_batch_rows r LEFT JOIN enrichment_proposals ep ON ep.id = r.proposal_id WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model')
    UNION SELECT r.offer_id FROM enrichment_batch_rows r WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model')) t0;
  PERFORM 1 FROM review_queue WHERE id IN (SELECT review_id FROM enrichment_batch_rows WHERE batch_id = p_batch AND result IN ('fact', 'model'))
      OR (item_type = 'agent_output' AND status = 'pending' AND item_id IN (SELECT 'enrich:' || o FROM unnest(v_offers) o)) ORDER BY id FOR UPDATE NOWAIT;
  PERFORM 1 FROM enrichment_proposals WHERE field = v_field AND offer_id = ANY (v_offers) ORDER BY id FOR UPDATE NOWAIT;
  v_offers := ARRAY(SELECT unnest(v_offers) UNION SELECT s.other FROM enrichment_batch_shared_offers(v_offers) s);
  PERFORM 1 FROM sale_offer_records WHERE offer_id = ANY (v_offers) ORDER BY offer_id FOR UPDATE NOWAIT;
  PERFORM 1 FROM properties WHERE id IN (SELECT property_id FROM property_offers WHERE offer_id = ANY (v_offers)) OR id IN (SELECT (x ->> 'id')::bigint FROM jsonb_array_elements(b.properties) x)
   ORDER BY id FOR UPDATE NOWAIT;

  -- Phân loại TRƯỚC khi gỡ: dòng nào đã có người làm tiếp thì để nguyên.
  UPDATE enrichment_batch_rows r SET kept_reason = k.ly_do
    FROM (SELECT x.row_id,
                 CASE WHEN ep.id IS NULL THEN 'da-gop'
                      WHEN ep.offer_id <> x.offer_id THEN 'da-chuyen-tin'
                      WHEN (ep.status, ep.decided_by, ep.applied_at) IS DISTINCT FROM (c.status, c.decided_by, c.applied_at) THEN 'nguoi-sua-sau'
                      WHEN EXISTS (SELECT 1 FROM field_assertions fa
                                    WHERE fa.subject_key = ANY (offer_subject_keys(o.source, o.originating_system_key, o.post_ids)) AND fa.field = v_field AND fa.retracted_at IS NULL
                                      AND fa.method = 'hitl' AND fa.created_at > b.decided_at
                                      AND NOT EXISTS (SELECT 1 FROM enrichment_batch_rows l WHERE l.batch_id = p_batch AND l.result IN ('fact', 'model') AND l.proposal_id::text = fa.evidence ->> 'proposal_id'))
                      THEN 'nguoi-sua-sau' END AS ly_do
            FROM enrichment_batch_rows x LEFT JOIN enrichment_proposals ep ON ep.id = x.proposal_id LEFT JOIN sale_offer_records o ON o.offer_id = ep.offer_id
            CROSS JOIN LATERAL jsonb_populate_record(NULL::enrichment_proposals, x.after -> 'proposal') c
           WHERE x.batch_id = p_batch AND x.result IN ('fact', 'model')) k
   WHERE r.row_id = k.row_id;
  SELECT coalesce(array_agg(proposal_id ORDER BY proposal_id), '{}') INTO v_sach FROM enrichment_batch_rows WHERE batch_id = p_batch AND result IN ('fact', 'model') AND kept_reason IS NULL;
  SELECT coalesce(jsonb_object_agg(p.id, jsonb_build_object('bedrooms', p.bedrooms, 'bathrooms', p.bathrooms, 'street', p.street)), '{}'::jsonb) INTO v_can
    FROM properties p WHERE p.id IN (SELECT (x ->> 'id')::bigint FROM jsonb_array_elements(b.properties) x);

  IF cardinality(v_sach) > 0 THEN
    -- Cùng việc với revert_enrichment nhưng một lần cho cả lô: hàm ấy quét trọn bảng tin cho từng đề xuất, 200 dòng mất 5 phút (đo 02/01). Rút phát biểu của
    -- lô (gồm phát biểu cùng giá trị mà hai tin chung bài dùng chung), phân xử lại tin, rồi ghi đúng dòng nhật ký của hàm ấy. Không đụng đề xuất superseded.
    UPDATE field_assertions fa SET retracted_at = clock_timestamp(), retract_reason = 'hoan-tac:' || v_ly
     WHERE fa.retracted_at IS NULL AND fa.id IN (
       SELECT x.id FROM field_assertions x WHERE x.evidence ? 'proposal_id' AND x.evidence ->> 'proposal_id' = ANY (v_sach::text[])
       UNION SELECT x.id FROM enrichment_proposals ep JOIN sale_offer_records o ON o.offer_id = ep.offer_id
         JOIN field_assertions x ON x.subject_key = o.source || ':' || coalesce(o.originating_system_key, o.post_ids[1]) AND x.field = ep.field AND x.retracted_at IS NULL
          AND x.value_key = assertion_value_key(ep.value) AND x.method = CASE WHEN coalesce(ep.decided_by, '') LIKE 'hitl:%' THEN 'hitl' ELSE ep.source END
        WHERE ep.id = ANY (v_sach));
    PERFORM resolve_offer_fields(v_offers);
    INSERT INTO ops_audit (actor, action, env, detail) SELECT 'hitl:' || p_user, 'enrich:revert', 'local', jsonb_build_object('reason', v_ly, 'ids', to_jsonb(v_sach), 'lo', p_batch,
        'reverted', jsonb_agg(jsonb_build_object('id', ep.id, 'offer_id', ep.offer_id, 'field', ep.field, 'value', ep.value) ORDER BY ep.id), 'skipped', '[]'::jsonb, 'reopened', '[]'::jsonb)
      FROM enrichment_proposals ep WHERE ep.id = ANY (v_sach);
    UPDATE enrichment_proposals ep SET status = c.status, route = c.route, decided_by = c.decided_by, applied_at = c.applied_at, review_id = c.review_id,
           reverted_by = c.reverted_by, reverted_at = c.reverted_at, revert_reason = c.revert_reason
      FROM (SELECT (jsonb_populate_record(NULL::enrichment_proposals, r.before -> 'proposal')).* FROM enrichment_batch_rows r
             WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND r.kept_reason IS NULL) c
     WHERE ep.id = c.id;

    -- Căn: ô đã đổi sau khi chấp thuận thì để nguyên; ô lô đã điền thì về trống, trừ khi tin sống của căn còn mang đúng số ấy.
    UPDATE properties p SET bedrooms = (m.moi ->> 'bedrooms')::int, bathrooms = (m.moi ->> 'bathrooms')::int, street = m.moi ->> 'street'
      FROM (SELECT s.id, jsonb_object_agg(s.o, CASE
                     WHEN s.nay IS DISTINCT FROM s.sau THEN s.nay
                     WHEN s.truoc IS NOT DISTINCT FROM s.sau THEN s.truoc
                     WHEN s.o = v_field THEN CASE WHEN EXISTS (SELECT 1 FROM property_offers po JOIN sale_offers o ON o.offer_id = po.offer_id WHERE po.property_id = s.id
                            AND CASE v_field WHEN 'bedrooms' THEN o.bedrooms::text WHEN 'bathrooms' THEN o.bathrooms::text END = s.sau) THEN s.sau ELSE s.truoc END
                     WHEN s.con_giu THEN s.sau ELSE s.truoc END) AS moi
              FROM (SELECT (x ->> 'id')::bigint AS id, o.o, x -> 'before' ->> o.o AS truoc, x -> 'after' ->> o.o AS sau, v_can -> (x ->> 'id') ->> o.o AS nay,
                           EXISTS (SELECT 1 FROM enrichment_batch_rows r JOIN property_offers po ON po.offer_id = r.offer_id
                                    WHERE r.batch_id = p_batch AND r.kept_reason IS NOT NULL AND po.property_id = (x ->> 'id')::bigint) AS con_giu
                      FROM jsonb_array_elements(b.properties) x CROSS JOIN (VALUES ('bedrooms'), ('bathrooms'), ('street')) o(o)) s
             GROUP BY s.id) m
     WHERE p.id = m.id;
    -- Căn mới gắn sau khi chấp thuận không có ảnh chụp: số của lô còn nằm ở căn mà không tin nào của căn còn mang thì bỏ.
    UPDATE properties p SET bedrooms = CASE WHEN v_field = 'bedrooms' THEN NULL ELSE p.bedrooms END, bathrooms = CASE WHEN v_field = 'bathrooms' THEN NULL ELSE p.bathrooms END
      FROM (SELECT DISTINCT po.property_id, assertion_value_key(ep.value) AS vk FROM enrichment_proposals ep JOIN property_offers po ON po.offer_id = ep.offer_id WHERE ep.id = ANY (v_sach)) l
     WHERE v_field IN ('bedrooms', 'bathrooms') AND p.id = l.property_id AND l.vk = CASE v_field WHEN 'bedrooms' THEN p.bedrooms::text ELSE p.bathrooms::text END
       AND NOT EXISTS (SELECT 1 FROM jsonb_array_elements(b.properties) x WHERE (x ->> 'id')::bigint = p.id)
       AND NOT EXISTS (SELECT 1 FROM property_offers po JOIN sale_offer_records o ON o.offer_id = po.offer_id
                        WHERE po.property_id = p.id AND CASE v_field WHEN 'bedrooms' THEN o.bedrooms = p.bedrooms ELSE o.bathrooms = p.bathrooms END);
    UPDATE properties p SET enrichment_log = p.enrichment_log || jsonb_build_array(jsonb_build_object('t', now(), 'src', 'enrich-revert', 'proposal_ids', l.ids, 'actor', 'hitl:' || p_user, 'reason', v_ly))
      FROM (SELECT po.property_id, jsonb_agg(DISTINCT ep.id) AS ids FROM enrichment_proposals ep JOIN enrichment_batch_shared_offers(v_offers) s ON s.offer_id = ep.offer_id
              JOIN property_offers po ON po.offer_id = s.other WHERE ep.id = ANY (v_sach) GROUP BY po.property_id) l
     WHERE p.id = l.property_id;

    -- Thẻ: trả trọn khi không ai đụng từ lúc chấp thuận, không có thẻ chờ mới cùng tin, và mọi dòng của lô trên thẻ đều trả được.
    FOR t IN SELECT r.review_id, min(r.offer_id) AS offer_id, (array_agg(r.before -> 'card' ORDER BY r.row_id))[1] AS truoc, (array_agg(r.after -> 'card' ORDER BY r.row_id))[1] AS sau,
                    bool_and(r.kept_reason IS NULL) AS du, array_agg(r.proposal_id) FILTER (WHERE r.kept_reason IS NULL) AS dx
               FROM enrichment_batch_rows r WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND r.review_id IS NOT NULL
              GROUP BY r.review_id HAVING bool_or(r.kept_reason IS NULL) ORDER BY r.review_id LOOP
      tr := jsonb_populate_record(NULL::review_queue, t.truoc);
      sa := jsonb_populate_record(NULL::review_queue, t.sau);
      CONTINUE WHEN tr.status IS DISTINCT FROM 'pending';  -- thẻ «Để sau»: lô không đụng, nên không có gì để trả
      SELECT * INTO nay FROM review_queue WHERE id = t.review_id;
      IF FOUND AND t.du AND (nay.item_id, nay.status, nay.decided_by, nay.decided_at, nay.decision_note, nay.evidence, nay.title, nay.ai_confidence)
                            IS NOT DISTINCT FROM (sa.item_id, sa.status, sa.decided_by, sa.decided_at, sa.decision_note, sa.evidence, sa.title, sa.ai_confidence)
         AND NOT EXISTS (SELECT 1 FROM review_queue k WHERE k.item_type = nay.item_type AND k.item_id = nay.item_id AND k.status = 'pending' AND k.id <> nay.id) THEN
        UPDATE review_queue SET status = tr.status, decided_by = tr.decided_by, decided_at = tr.decided_at, decision_note = tr.decision_note, evidence = tr.evidence,
               title = tr.title, ai_confidence = tr.ai_confidence WHERE id = t.review_id;
      ELSE
        INSERT INTO review_queue (item_type, item_id, title, evidence) VALUES ('agent_output', 'enrich:' || t.offer_id, 'Bổ sung dữ liệu: ' || t.offer_id, tr.evidence - 'doi_chieu')
        ON CONFLICT (item_type, item_id) WHERE status = 'pending' DO NOTHING;
        SELECT id INTO STRICT v_dich FROM review_queue WHERE item_type = 'agent_output' AND item_id = 'enrich:' || t.offer_id AND status = 'pending';
        UPDATE enrichment_proposals SET review_id = v_dich WHERE id = ANY (t.dx);
        PERFORM enrichment_batch_refresh_card(v_dich);
        v_dung := v_dung + 1;
      END IF;
    END LOOP;
  END IF;

  UPDATE enrichment_batches SET status = 'withdrawn', withdrawn_by = p_user, withdrawn_at = now(), withdraw_reason_kind = p_kind, withdraw_note = nullif(btrim(p_note), '') WHERE batch_id = p_batch;
  RETURN jsonb_build_object('restored', cardinality(v_sach), 'cards_rebuilt', v_dung, 'already', false, 'kept', (
    SELECT coalesce(jsonb_agg(jsonb_build_object('proposal_id', proposal_id, 'reason', kept_reason) ORDER BY proposal_id), '[]'::jsonb)
      FROM enrichment_batch_rows WHERE batch_id = p_batch AND kept_reason IS NOT NULL));
END $$;

COMMIT;
