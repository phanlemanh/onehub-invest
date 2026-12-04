BEGIN READ ONLY;
SET LOCAL statement_timeout='600s';
WITH t AS MATERIALIZED (SELECT o.offer_id, o.post_ids, o.kind, nullif(btrim(o.block_raw),'') br, ob.status, ob.muc FROM sale_offers o LEFT JOIN offer_building ob USING (offer_id)
                          WHERE o.source='S03' AND o.property_type='apartment'),
d AS MATERIALIZED (SELECT DISTINCT ON (post_id) post_id, probabilities->'o' o FROM silver_labels
                    WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND probabilities->>'nguon'='doc-gop' AND json_ok
                    ORDER BY post_id, labeled_at DESC, label_id DESC),
f AS (SELECT t.offer_id,
        count(DISTINCT upper(o->'building'->>'v')) FILTER (WHERE o->'building'->>'cc'='chu_bai' AND (o->'building'->>'trich_ok')::boolean AND position(upper(o->'building'->>'v') IN upper(o->'building'->>'trich'))>0) nt,
        count(DISTINCT upper(o->'subzone'->>'v')) FILTER (WHERE o->'subzone'->>'cc'='chu_bai' AND (o->'subzone'->>'trich_ok')::boolean AND position(upper(o->'subzone'->>'v') IN upper(o->'subzone'->>'trich'))>0) np,
        bool_or(o->'building'->>'v' IS NOT NULL AND NOT (o->'building'->>'cc'='chu_bai' AND (o->'building'->>'trich_ok')::boolean AND position(upper(o->'building'->>'v') IN upper(o->'building'->>'trich'))>0)) toa_truot
        FROM t CROSS JOIN LATERAL unnest(t.post_ids) pid JOIN d ON d.post_id=pid GROUP BY t.offer_id),
k AS (SELECT t.*, COALESCE(f.nt,0) nt, COALESCE(f.np,0) np, COALESCE(f.toa_truot,false) toa_truot FROM t LEFT JOIN f USING (offer_id))
SELECT jsonb_pretty(jsonb_build_object(
 'tong', count(*),
 'gan_nut__co_block_raw', count(*) FILTER (WHERE status='gan' AND br IS NOT NULL),
 'gan_nut__khong_block_raw', count(*) FILTER (WHERE status='gan' AND br IS NULL),
 'xung_dot', count(*) FILTER (WHERE status='xung_dot'),
 'chua_gan__co_block_raw', count(*) FILTER (WHERE status IS NULL AND br IS NOT NULL),
 'chua_gan__co_block_raw__toa_doc_dat', count(*) FILTER (WHERE status IS NULL AND br IS NOT NULL AND nt>0),
 'chua_gan__khong_block_raw__toa_doc_dat_1', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt=1),
 'chua_gan__khong_block_raw__toa_doc_dat_nhieu', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt>1),
 'chua_gan__khong_block_raw__chi_pk_dat', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt=0 AND np>=1),
 'chua_gan__khong_block_raw__pk_dat_nhieu', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND np>1),
 'chua_gan__khong_block_raw__toa_va_pk_dat', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt>=1 AND np>=1),
 'chua_gan__toa_doc_truot', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt=0 AND toa_truot),
 'chua_gan__khong_gi', count(*) FILTER (WHERE status IS NULL AND br IS NULL AND nt=0 AND np=0),
 'thue', count(*) FILTER (WHERE kind<>'sale'))) FROM k;
ROLLBACK;
