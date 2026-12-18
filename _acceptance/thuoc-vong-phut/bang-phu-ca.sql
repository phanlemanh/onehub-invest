-- bang-phu-ca.sql — BT22 thước vòng phút, S1: điền ô «chờ đo trên máy thu» của bảng phủ ca (design §5). CHỈ ĐỌC, chỉ in số đếm.
-- Chạy trên Mac mini (DB máy thu), không chạy trên DB dùng chung của máy khác:
--   docker exec -i -e PGPASSWORD=oneinvest -e "PGOPTIONS=-c default_transaction_read_only=on" one-invest-db \
--     psql -U oneinvest -h localhost -d oneinvest -v ON_ERROR_STOP=1 -At -F ' | ' < _acceptance/thuoc-vong-phut/bang-phu-ca.sql
-- Cửa sổ: 7 ngày trọn giờ VN trước hôm nay. Không in mã tin, mã bài, tên hay chữ bài — chỉ (chiều, giá trị, số tin).
-- Ô «lượt sync sau M3» đọc nhật ký, không có ở đây: chạy lệnh đo khi có mã (nhóm «chờ lên cloud»).
BEGIN TRANSACTION READ ONLY;
SET LOCAL statement_timeout = '300s';
WITH cua_so AS (
  SELECT ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date - 7)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS tu,
         ((now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date)::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh' AS den
),
tin AS (
  SELECT o.offer_id, o.kind, o.post_ids,
    (SELECT min(z.posted_at) FROM stg_zalo_posts z WHERE z.post_id = ANY(o.post_ids)) AS m0,
    (o.offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) AS chi_anh
  FROM sale_offers o, cua_so c
  WHERE o.source = 'S03' AND o.first_seen >= c.tu
),
mau AS (SELECT t.* FROM tin t, cua_so c WHERE t.m0 >= c.tu AND t.m0 < c.den),
moc AS (
  SELECT m.*,
    cardinality(m.post_ids) AS so_bai,
    (SELECT min(f.created_at) FROM field_assertions f WHERE f.retracted_at IS NULL
       AND f.subject_key = ANY(ARRAY(SELECT 'S03:' || x FROM unnest(m.post_ids) x))) AS m2,
    (SELECT min(s.labeled_at) FROM silver_labels s WHERE s.source_code = 'S03' AND s.json_ok
       AND s.probabilities->>'nguon' = 'doc-gop' AND s.post_id = ANY(m.post_ids)) AS l,
    EXISTS (SELECT 1 FROM stg_zalo_posts z WHERE z.post_id = ANY(m.post_ids) AND z.agent_id = 'apify-facebook') AS duong_apify
  FROM mau m
),
moc2 AS (
  SELECT k.*,
    (SELECT min(f.created_at) FROM field_assertions f WHERE f.retracted_at IS NULL AND k.l IS NOT NULL
       AND f.created_at >= k.l
       AND (f.method = 'e2_llm' OR f.rule_id IN ('du-an-ten-bai', 'ghep-toa-chu-model', 'ghep-toa-model'))
       AND f.subject_key = ANY(ARRAY(SELECT 'S03:' || x FROM unnest(k.post_ids) x))) AS a
  FROM moc k
)
SELECT chieu, gia_tri, count(*) AS so_tin FROM (
  SELECT 'loai tin' AS chieu, coalesce(kind, 'null') AS gia_tri FROM moc2
  UNION ALL SELECT 'tin chi-anh', CASE WHEN chi_anh THEN 'co' ELSE 'khong' END FROM moc2
  UNION ALL SELECT 'so bai cua tin', CASE WHEN so_bai >= 2 THEN '>=2' ELSE '1' END FROM moc2 WHERE NOT chi_anh
  UNION ALL SELECT 'moc M2', CASE WHEN m2 IS NULL THEN 'vang' ELSE 'co' END FROM moc2 WHERE NOT chi_anh
  UNION ALL SELECT 'nhan doc gop', CASE WHEN l IS NOT NULL THEN 'co' WHEN duong_apify THEN 'vang - duong apify'
      WHEN m0 >= (SELECT den FROM cua_so) - interval '2 days' THEN 'vang - chua toi luot' ELSE 'vang - bo sot' END
    FROM moc2 WHERE NOT chi_anh
  UNION ALL SELECT 'phat bieu model sau L', CASE WHEN a IS NULL THEN 'khong' ELSE 'co' END FROM moc2 WHERE NOT chi_anh AND l IS NOT NULL
  UNION ALL SELECT 'thu tu moc', CASE
      WHEN m2 IS NOT NULL AND m2 < m0 THEN 'dao chang 2'
      WHEN m2 IS NOT NULL AND coalesce(a, l) < m2 THEN 'dao chang 3'
      ELSE 'dung' END FROM moc2 WHERE NOT chi_anh
) x
GROUP BY chieu, gia_tri ORDER BY chieu, gia_tri;
ROLLBACK;
