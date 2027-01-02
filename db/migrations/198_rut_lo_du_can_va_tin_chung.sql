-- 198_rut_lo_du_can_va_tin_chung.sql — NB5 chap-thuan-lo-bo-sung-tin: thay thân withdraw_enrichment_batch của 195 (bản soát độc lập 02/01, AC-8).
-- Năm ca 195 trả chưa đúng: tin chung bài còn số vì dòng đã gộp giữ phát biểu; căn của tin chung bài nhận số từ lượt duyệt khác; ô khác của căn mất số khi tin khác
-- còn mang nó; dòng đã chuyển tin bị bỏ sót khi xét căn; người duyệt đề xuất song sinh cùng giá trị sau lô. Không bảng, không cột, không ghi dữ liệu. KHÔNG sync cloud.
-- Thêm một lý do ở kept: tin-chung-con-giu. Lùi: chạy lại thân cũ ở 195 (CREATE OR REPLACE); lui-195.sql bỏ cả hàm.

BEGIN;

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
  v_tin_sach text[];     -- tin của các dòng trả được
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
  WITH chung AS MATERIALIZED (SELECT * FROM enrichment_batch_shared_offers(v_offers))
  UPDATE enrichment_batch_rows r SET kept_reason = k.ly_do
    FROM (SELECT x.row_id,
                 CASE WHEN ep.id IS NULL THEN 'da-gop'
                      WHEN ep.offer_id <> x.offer_id THEN 'da-chuyen-tin'
                      WHEN (ep.status, ep.decided_by, ep.applied_at) IS DISTINCT FROM (c.status, c.decided_by, c.applied_at) THEN 'nguoi-sua-sau'
                      WHEN EXISTS (SELECT 1 FROM field_assertions fa
                                    WHERE fa.subject_key = ANY (offer_subject_keys(o.source, o.originating_system_key, o.post_ids)) AND fa.field = v_field AND fa.retracted_at IS NULL
                                      AND fa.method = 'hitl' AND fa.created_at > b.decided_at
                                      AND NOT EXISTS (SELECT 1 FROM enrichment_batch_rows l WHERE l.batch_id = p_batch AND l.result IN ('fact', 'model') AND l.proposal_id::text = fa.evidence ->> 'proposal_id'))
                      THEN 'nguoi-sua-sau'
                      -- Người duyệt một đề xuất khác cùng giá trị sau lô: phát biểu trùng khoá nên không có dòng mới, chỉ đề xuất ấy làm chứng.
                      WHEN EXISTS (SELECT 1 FROM chung s JOIN enrichment_proposals e2 ON e2.offer_id = s.other AND e2.field = v_field
                                    WHERE s.offer_id = ep.offer_id AND e2.status = 'applied' AND e2.decided_by LIKE 'hitl:%' AND e2.applied_at >= b.decided_at
                                      AND NOT EXISTS (SELECT 1 FROM enrichment_batch_rows l WHERE l.batch_id = p_batch AND l.result IN ('fact', 'model') AND l.proposal_id = e2.id))
                      THEN 'nguoi-sua-sau' END AS ly_do
            FROM enrichment_batch_rows x LEFT JOIN enrichment_proposals ep ON ep.id = x.proposal_id LEFT JOIN sale_offer_records o ON o.offer_id = ep.offer_id
            CROSS JOIN LATERAL jsonb_populate_record(NULL::enrichment_proposals, x.after -> 'proposal') c
           WHERE x.batch_id = p_batch AND x.result IN ('fact', 'model')) k
   WHERE r.row_id = k.row_id;
  -- Hai dòng của lô đỡ nhau qua bài chung: dòng kia phải giữ thì dòng này cũng không trả sạch được. Lan tới khi không thêm dòng nào.
  LOOP
    UPDATE enrichment_batch_rows r SET kept_reason = 'tin-chung-con-giu'
      FROM enrichment_proposals ep JOIN sale_offer_records o ON o.offer_id = ep.offer_id
     WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND r.kept_reason IS NULL AND ep.id = r.proposal_id
       AND EXISTS (SELECT 1 FROM enrichment_batch_rows k LEFT JOIN enrichment_proposals ek ON ek.id = k.proposal_id JOIN sale_offer_records ko ON ko.offer_id = coalesce(ek.offer_id, k.offer_id)
                     JOIN field_assertions fa ON fa.field = v_field AND fa.retracted_at IS NULL
                      AND (   (fa.evidence ->> 'proposal_id' = k.proposal_id::text AND fa.subject_key = ANY (offer_subject_keys(o.source, o.originating_system_key, o.post_ids)))
                           OR (fa.evidence ->> 'proposal_id' = r.proposal_id::text AND fa.subject_key = ANY (offer_subject_keys(ko.source, ko.originating_system_key, ko.post_ids)) AND k.kept_reason <> 'nguoi-sua-sau'))
                    WHERE k.batch_id = p_batch AND k.result IN ('fact', 'model') AND k.kept_reason IS NOT NULL);
    EXIT WHEN NOT FOUND;
  END LOOP;
  SELECT coalesce(array_agg(r.proposal_id ORDER BY r.proposal_id), '{}'), coalesce(array_agg(DISTINCT ep.offer_id), '{}') INTO v_sach, v_tin_sach
    FROM enrichment_batch_rows r JOIN enrichment_proposals ep ON ep.id = r.proposal_id WHERE r.batch_id = p_batch AND r.result IN ('fact', 'model') AND r.kept_reason IS NULL;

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

    -- Căn: một ô «từ lô mà ra» khi lô đã điền nó và nó chưa đổi, hoặc nó mang đúng số của lô mà lúc chấp thuận còn trống (căn của tin chung bài, căn mới gắn).
    -- Ô ấy về như trước lô, trừ khi có tin sống khác của căn còn mang đúng số đó. Ô khác của tin trong lô thì không tính: tin ấy có số sẵn từ trước, căn thì chưa.
    WITH cham AS MATERIALIZED (
      SELECT po.property_id AS id, array_agg(DISTINCT assertion_value_key(ep.value)) AS so_lo
        FROM enrichment_proposals ep JOIN enrichment_batch_shared_offers(v_offers) s ON s.offer_id = ep.offer_id JOIN property_offers po ON po.offer_id = s.other
       WHERE ep.id = ANY (v_sach) GROUP BY 1
    ), anh AS MATERIALIZED (SELECT (x ->> 'id')::bigint AS id, x -> 'before' AS truoc, x -> 'after' AS sau FROM jsonb_array_elements(b.properties) x),
    o3 AS MATERIALIZED (
      SELECT pr.id, c.o, c.nay, a.truoc ->> c.o AS truoc,
             coalesce((a.truoc ->> c.o) IS DISTINCT FROM (a.sau ->> c.o) AND c.nay = (a.sau ->> c.o), false)
             OR coalesce(c.o = v_field AND (a.sau ->> c.o) IS NULL AND c.nay = ANY (h.so_lo), false) AS tu_lo
        FROM properties pr LEFT JOIN anh a ON a.id = pr.id LEFT JOIN cham h ON h.id = pr.id
       CROSS JOIN LATERAL (VALUES ('bedrooms', pr.bedrooms::text), ('bathrooms', pr.bathrooms::text), ('street', pr.street)) c(o, nay)
       WHERE a.id IS NOT NULL OR h.id IS NOT NULL
    ), moi AS (
      SELECT o3.id, jsonb_object_agg(o3.o, CASE WHEN o3.tu_lo AND NOT EXISTS (
               SELECT 1 FROM property_offers po JOIN sale_offers so ON so.offer_id = po.offer_id
                WHERE po.property_id = o3.id AND (o3.o = v_field OR po.offer_id <> ALL (v_tin_sach))
                  AND lower(CASE o3.o WHEN 'bedrooms' THEN so.bedrooms::text WHEN 'bathrooms' THEN so.bathrooms::text ELSE so.street_raw END) = lower(o3.nay))
             THEN o3.truoc ELSE o3.nay END) AS m
        FROM o3 GROUP BY o3.id HAVING bool_or(o3.tu_lo))
    UPDATE properties p SET bedrooms = (moi.m ->> 'bedrooms')::int, bathrooms = (moi.m ->> 'bathrooms')::int, street = moi.m ->> 'street' FROM moi WHERE p.id = moi.id;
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
