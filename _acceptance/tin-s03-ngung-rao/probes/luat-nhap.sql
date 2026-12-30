-- Bản NHÁP của luật để đếm ở Cổng Phạm vi (GT22). Chỉ chạy trên DB dùng một lần, sau khi nạp nguyên văn 085. Không phải migration.
-- 1. Chỉ S03. S05, S06 không có N nên luật không đụng tới.
CREATE OR REPLACE FUNCTION ngung_rao_sau_ngay(p_source text)
RETURNS integer LANGUAGE sql IMMUTABLE AS $$ SELECT CASE WHEN p_source = 'S03' THEN coalesce(nullif(current_setting('gt22.n', true), '')::int, 21) END $$;

-- 2. Quãng kênh S03 đứt: hai bài liền nhau của CẢ nguồn cách nhau từ gt22.gio giờ trở lên (mặc định 6).
CREATE OR REPLACE FUNCTION s03_quang_dut()
RETURNS TABLE (tu timestamptz, den timestamptz) LANGUAGE sql STABLE AS $$
  SELECT x.truoc, x.posted_at
    FROM (SELECT p.posted_at, lag(p.posted_at) OVER (ORDER BY p.posted_at) AS truoc
            FROM stg_zalo_posts p WHERE p.posted_at IS NOT NULL AND coalesce(p.agent_id, '') <> 'apify-facebook'
             AND split_part(p.snapshot_id, '__', 2) !~* '(mock|test|e2e|example)' AND coalesce(p.agent_id, '') !~* '^(e2e|test|mock)') x
   WHERE x.posted_at - x.truoc >= make_interval(hours => coalesce(nullif(current_setting('gt22.gio', true), '')::int, 6))
$$;

-- 3. Số giây kênh đứt nằm trong quãng im của một tin.
CREATE OR REPLACE FUNCTION s03_dut_trong(p_tu timestamptz, p_den timestamptz)
RETURNS interval LANGUAGE sql STABLE AS $$
  SELECT coalesce(sum(least(q.den, p_den) - greatest(q.tu, p_tu)), interval '0')
    FROM gt22_dut q WHERE q.den > p_tu AND q.tu < p_den
$$;
