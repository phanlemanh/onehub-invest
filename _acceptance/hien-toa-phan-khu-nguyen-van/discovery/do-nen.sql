BEGIN READ ONLY;
SET LOCAL statement_timeout='600s';
WITH t AS MATERIALIZED (SELECT o.offer_id, o.post_ids, ob.status, ob.muc FROM sale_offers o LEFT JOIN offer_building ob USING (offer_id)
                          WHERE o.source='S03' AND o.property_type='apartment'),
d AS MATERIALIZED (SELECT DISTINCT ON (post_id) post_id, probabilities->'o' o FROM silver_labels
                    WHERE source_code='S03' AND prompt_version='dg3-s03-v3' AND probabilities->>'nguon'='doc-gop' AND json_ok
                    ORDER BY post_id, labeled_at DESC, label_id DESC),
f AS (SELECT t.offer_id,
        bool_or(o->'building'->>'v' IS NOT NULL) toa_co,
        bool_or(o->'building'->>'v' IS NOT NULL AND o->'building'->>'cc'='chu_bai' AND (o->'building'->>'trich_ok')::boolean
                AND position(upper(o->'building'->>'v') IN upper(o->'building'->>'trich'))>0) toa_dat,
        bool_or(o->'subzone'->>'v' IS NOT NULL AND o->'subzone'->>'cc'='chu_bai' AND (o->'subzone'->>'trich_ok')::boolean
                AND position(upper(o->'subzone'->>'v') IN upper(o->'subzone'->>'trich'))>0) pk_dat,
        (array_agg(DISTINCT o->'building'->>'cc'))::text cc
        FROM t CROSS JOIN LATERAL unnest(t.post_ids) pid JOIN d ON d.post_id=pid GROUP BY t.offer_id)
SELECT jsonb_pretty(jsonb_build_object(
 'tong', (SELECT count(*) FROM t),
 'gan_nut', (SELECT count(*) FROM t WHERE status='gan'),
 'gan_toa', (SELECT count(*) FROM t WHERE muc='toa'),
 'gan_vung', (SELECT count(*) FROM t WHERE muc='vung'),
 'co_doc_gop', (SELECT count(*) FROM f),
 'chua_gan_co_toa_doc', (SELECT count(*) FROM f JOIN t USING (offer_id) WHERE t.status IS DISTINCT FROM 'gan' AND toa_co),
 'chua_gan_toa_dat', (SELECT count(*) FROM f JOIN t USING (offer_id) WHERE t.status IS DISTINCT FROM 'gan' AND toa_dat),
 'chua_gan_toa_hoac_pk_dat', (SELECT count(*) FROM f JOIN t USING (offer_id) WHERE t.status IS DISTINCT FROM 'gan' AND (toa_dat OR pk_dat)),
 'cc_mau', (SELECT jsonb_agg(DISTINCT cc) FROM f)));
ROLLBACK;
