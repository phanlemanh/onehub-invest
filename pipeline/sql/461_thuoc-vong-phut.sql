-- 461_thuoc-vong-phut.sql — BT22 thước vòng phút: mốc thô từng tin S03 «vào máy → tin đã làm giàu có trên API». CHỈ ĐỌC.
-- Không thuộc lượt chạy 4xx nào: chỉ scripts/thuoc-vong-phut/thuoc-vong-phut.mjs đọc tệp này, chạy trong giao dịch READ ONLY.
-- Thiết kế: docs/superpowers/specs/2026-12-16-thuoc-vong-phut-design.md §2. Kẹp mốc, mốc API (nhật ký sync), nhóm và phân vị ở JS.
--
-- Tệp có hai câu, tách bằng dòng «-- @cau <tên>»; lệnh thay /*LOC_SYNC*/ bằng vị từ lọc dòng sale_offers của
-- pipeline/sync-cloud.mjs (childFilterSql + locTinAnh — nhập, không chép), để mẫu là đúng tập tin lên API.
--
-- Câu moc-tin — tham số:
--   $1 date ngày vào máy đầu (VN) · $2 date ngày vào máy cuối (VN) · $3 text KIND.sale · $4 text KIND.rent_lt
--   $5 text PROMPT_VERSION của đọc gộp (agent/src/enrich/doc-gop-s03/prompt.ts) · $6 text method model (ASSERTION_METHOD.e2_llm)
--   $7 text[] rule_id phát biểu do model sinh (du-an-ten-bai, ghep-toa-chu-model, ghep-toa-model — nhập từ pipeline/lib)
-- Mốc thô:
--   m0  vào máy      bài sớm nhất trong post_ids (= «dang» của 460)
--   m1  ranh 1/2     captured_at (giờ đóng snapshot) của bài sớm nhất — Hỏi-2, Mạnh duyệt 16/12
--   m2  thành tin    phát biểu đầu tiên chưa rút trên mọi bài của tin (= «san_sang» của 460)
--   m3l nhãn đọc gộp sớm nhất trên bài của tin (S03, đúng PROMPT_VERSION, json_ok, probabilities.nguon = doc-gop)
--   m3a phát biểu do model sinh đầu tiên trên tin có giờ ≥ m3l
-- len_api = tin qua vị từ sync; tin không qua (chỉ đọc từ ảnh) không vào mẫu, đếm riêng «không lên API».
-- @cau moc-tin
WITH ung_vien AS (
  SELECT o.offer_id, o.post_ids, coalesce((/*LOC_SYNC*/), false) AS len_api,
    ARRAY(SELECT 'S03:' || x FROM unnest(o.post_ids) x) AS chu_the
  FROM sale_offers o
  -- first_seen ≥ giờ vào máy, nên lọc trước theo first_seen không bỏ sót tin vào máy trong cửa sổ
  WHERE o.source = 'S03' AND o.kind IN ($3, $4)
    AND o.first_seen >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh')
),
moc0 AS (
  SELECT u.offer_id, u.len_api, u.chu_the, p.m0, p.m1, fa.m2, nh.m3l
  FROM ung_vien u
  CROSS JOIN LATERAL (
    SELECT min(z.posted_at) AS m0,
      (array_agg(z.captured_at ORDER BY z.posted_at NULLS LAST, z.captured_at NULLS LAST))[1] AS m1
    FROM stg_zalo_posts z WHERE z.post_id = ANY(u.post_ids)
  ) p
  LEFT JOIN LATERAL (
    SELECT min(f.created_at) AS m2 FROM field_assertions f
    WHERE f.retracted_at IS NULL AND f.subject_key = ANY(u.chu_the)
  ) fa ON true
  LEFT JOIN LATERAL (
    SELECT min(s.labeled_at) AS m3l FROM silver_labels s
    WHERE s.source_code = 'S03' AND s.post_id = ANY(u.post_ids) AND s.prompt_version = $5 AND s.json_ok
      AND s.probabilities->>'nguon' = 'doc-gop'
  ) nh ON true
  WHERE (p.m0 AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN $1::date AND $2::date
),
-- m3a: nối băm một lượt với phát biểu model của bài S03, không LATERAL theo từng tin. Vị từ giữ nguyên bản trước (không lọc
-- retracted_at), nên chỉ mục một phần field_assertions_subject_idx không dùng được: dạng LATERAL quét tuần tự field_assertions
-- cho mỗi tin, E8 quá 300 s trên máy thu (lượt chấm 1, 16/12); dạng này một lượt quét, câu xong ~1,2 s.
ma AS (
  SELECT m.offer_id, min(f.created_at) AS m3a
  FROM moc0 m
  CROSS JOIN LATERAL unnest(m.chu_the) AS ct(sk)
  JOIN (
    SELECT f.subject_key, f.created_at FROM field_assertions f
    WHERE f.subject_key LIKE 'S03:%' AND (f.method = $6 OR f.rule_id = ANY($7::text[]))
  ) f ON f.subject_key = ct.sk
  WHERE m.m3l IS NOT NULL AND f.created_at >= m.m3l
  GROUP BY m.offer_id
),
moc AS (
  SELECT m.offer_id, m.len_api, m.m0, m.m1, m.m2, m.m3l, ma.m3a
  FROM moc0 m LEFT JOIN ma ON ma.offer_id = m.offer_id
)
SELECT offer_id, len_api, to_char((m0 AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, 'YYYY-MM-DD') AS ngay, m0, m1, m2, m3l, m3a
FROM moc
ORDER BY m0, offer_id;
-- @cau moc-transform — $1 date ngày vào máy đầu (VN).
-- Giờ mọi phát biểu S03 từ ba ngày trước cửa sổ: dấu các lượt transform đã chạy. Tin có nhãn mà không có phát biểu model sau
-- nhãn thì mốc model đọc là giờ đầu tiên ≥ nhãn trong dãy này (lượt transform kế sau nhãn). Trả mili giây epoch tăng dần.
SELECT coalesce(array_agg(t ORDER BY t), '{}') AS gio
FROM (
  SELECT DISTINCT (extract(epoch FROM f.created_at) * 1000)::float8 AS t
  FROM field_assertions f
  WHERE f.subject_key LIKE 'S03:%'
    AND f.created_at >= ($1::date::timestamp AT TIME ZONE 'Asia/Ho_Chi_Minh') - interval '3 days'
) x;
