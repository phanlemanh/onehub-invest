-- 192_ngung_rao_chi_s03.sql — GT22 tin-s03-ngung-rao: luật «không thấy lại quá 21 ngày thì ngừng rao» của 085 chỉ còn áp cho S03,
-- và ngày im không tính lúc cả kênh S03 đứt. Thiết kế: docs/superpowers/specs/2026-12-30-tin-s03-ngung-rao-design.md · hợp đồng
-- _acceptance/tin-s03-ngung-rao/contract.md (Cổng Phạm vi Mạnh duyệt 02/01/2027).
-- Chỉ hàm (CREATE OR REPLACE), không đổi bảng, không ghi dòng nào; áp lại nhiều lần được. Cần 085 đã áp: 085 và 192 áp chung một giao
-- dịch, vì giữa hai tệp luật còn chạm S05, S06. ghi_khong_thay_lai, bang_chung_chao, resolve_offer_status giữ nguyên.
-- Lùi: db/migrations/lui/lui-192.sql rồi chạy một lượt pipeline/trang-thai-chao.mjs.

DO $$
BEGIN
  IF to_regprocedure('ghi_khong_thay_lai(text[])') IS NULL THEN
    RAISE EXCEPTION '192 cần 085 đã áp: thiếu hàm ghi_khong_thay_lai';
  END IF;
END $$;

-- 1. Ngưỡng theo nguồn — chỗ DUY NHẤT khai (app/src/lib/offers-public.ts và data-api/src/routes/listings.ts chép số 21, ca GT22-AC-3 giữ khớp).
--    Nguồn NULL thì luật không đụng tới tin của nó; phát biểu luật cũ của nguồn ấy bị rút ở lượt trạng thái kế.
CREATE OR REPLACE FUNCTION ngung_rao_sau_ngay(p_source text)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE WHEN p_source = 'S03' THEN 21 END
$$;

-- 2. Quãng cả kênh S03 đứt: hai bài liền nhau của CẢ nguồn cách nhau từ 6 giờ. Không tính bài không đi qua kênh: bài S05 (apify-facebook) và
--    bài dựng bằng máy (dấu snapshot-source, agent của pipeline/lib/test-posts.mjs). Bài thử gửi vào nhóm thật vẫn tính, vì nó chứng kênh sống.
CREATE OR REPLACE FUNCTION s03_quang_dut()
RETURNS TABLE (tu timestamptz, den timestamptz) LANGUAGE sql STABLE AS $$
  SELECT x.truoc, x.posted_at
    FROM (SELECT p.posted_at, lag(p.posted_at) OVER (ORDER BY p.posted_at) AS truoc
            FROM stg_zalo_posts p
           WHERE p.posted_at IS NOT NULL
             AND coalesce(p.agent_id, '') <> 'apify-facebook' AND coalesce(p.agent_id, '') !~* '^(e2e|test|mock)'
             AND split_part(coalesce(p.snapshot_id, ''), '__', 2) <> 'example'
             AND split_part(coalesce(p.snapshot_id, ''), '__', 2) !~* '(mock|test|e2e)') x
   WHERE x.posted_at - x.truoc >= interval '6 hours'
$$;
COMMENT ON FUNCTION s03_quang_dut() IS 'GT22: quãng cả kênh S03 đứt (hai bài liền nhau cách từ 6 giờ), trừ khỏi ngày im của tin';

-- 3. Tin đang «không thấy lại»: thân 085, cùng chữ ký, thêm đúng một số hạng vào điều kiện. Mốc thu − lần thấy cuối > ngưỡng + phần kênh đứt
--    nằm trong quãng ấy. Quãng đứt tính một lần (MATERIALIZED).
CREATE OR REPLACE FUNCTION bang_chung_khong_thay_lai(p_offer_ids text[])
RETURNS TABLE (offer_id text, subj text, n_ngay integer, lan_thay_cuoi timestamptz, moc_thu timestamptz)
LANGUAGE sql STABLE AS $$
  WITH r AS (
    SELECT r.offer_id, r.source, r.originating_system_key AS osk, r.post_ids, r.last_seen,
           r.source || ':' || coalesce(r.originating_system_key, r.post_ids[1]) AS subj,
           offer_subject_keys(r.source, r.originating_system_key, r.post_ids) AS subjs,
           ngung_rao_sau_ngay(r.source) AS n
      FROM sale_offer_records r
     WHERE (p_offer_ids IS NULL OR r.offer_id = ANY (p_offer_ids))
       AND r.retired_at IS NULL
       AND ngung_rao_sau_ngay(r.source) IS NOT NULL
       AND coalesce(r.originating_system_key, r.post_ids[1]) IS NOT NULL
  ),
  moc_s06 AS (SELECT s.region_v2, s.ad_type, max(s.captured_at) AS m FROM stg_chotot_ads s GROUP BY 1, 2),
  nhom AS (SELECT p.group_name, max(p.posted_at) AS m FROM stg_zalo_posts p WHERE p.group_name IS NOT NULL GROUP BY 1),
  dut AS MATERIALIZED (SELECT q.tu, q.den FROM s03_quang_dut() q),
  x AS (
    SELECT r.offer_id, greatest(r.last_seen, s.captured_at) AS lan, ms.m AS moc
      FROM r
      JOIN stg_chotot_ads s ON s.list_id::text = r.osk
      JOIN moc_s06 ms ON ms.region_v2 = s.region_v2 AND ms.ad_type = s.ad_type
     WHERE r.source = 'S06'
    UNION ALL
    SELECT r.offer_id, r.last_seen,
           (SELECT max(n.m) FROM stg_zalo_posts p JOIN nhom n ON n.group_name = p.group_name
             WHERE p.post_id = ANY (r.post_ids))
      FROM r WHERE r.source = 'S03'
    UNION ALL
    SELECT r.offer_id, r.last_seen,
           (SELECT max(o.last_seen) FROM sale_offer_records o WHERE o.source = 'S05' AND o.retired_at IS NULL)
      FROM r WHERE r.source = 'S05'
  )
  SELECT r.offer_id, r.subj, r.n, x.lan, x.moc
    FROM r JOIN x ON x.offer_id = r.offer_id
   WHERE x.moc > x.lan + make_interval(days => r.n)
     AND (r.source <> 'S03'
          OR x.moc > x.lan + make_interval(days => r.n)
                   + (SELECT coalesce(sum(least(d.den, x.moc) - greatest(d.tu, x.lan)), interval '0')
                        FROM dut d WHERE d.den > x.lan AND d.tu < x.moc))
     AND NOT EXISTS (SELECT 1 FROM field_assertions fa
                      WHERE fa.subject_key = ANY (r.subjs) AND fa.field = 'offer_status' AND fa.retracted_at IS NULL
                        AND fa.value IN ('active_under_contract', 'closed')
                        AND coalesce(fa.evidence ->> 'offer_id', r.offer_id) = r.offer_id)
$$;
