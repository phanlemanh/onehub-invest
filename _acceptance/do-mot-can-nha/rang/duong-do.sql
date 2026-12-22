-- duong-do.sql — Đường đo của DO2 (hợp đồng do-mot-can-nha, mục «Đường đo»): chuỗi ngày liên tiếp dài nhất mỗi check_name.
-- do2-gan-dung, do2-tach-nham, do2-gop-nham: chỉ ngày có ô tỉ lệ tuần (detail.nay khác null) và status khác skip — ngày
-- «chưa soát» làm đứt chuỗi; do2-tre-ngung-rao: ngày có dòng. Một ngày đạt khi MỌI dòng của check_name ngày đó đạt (gan-dung có
-- ba mức). SỐNG khi cả bốn chuỗi ≥ 7. Chỉ đọc.
WITH dong AS (
  SELECT check_name, (detail::jsonb ->> 'ngay')::date AS ngay,
         bool_and(check_name = 'do2-tre-ngung-rao'
                  OR (status <> 'skip' AND jsonb_typeof(detail::jsonb -> 'nay') = 'object')) AS dat
    FROM dq_check_results
   WHERE check_name IN ('do2-gan-dung', 'do2-tach-nham', 'do2-gop-nham', 'do2-tre-ngung-rao')
     AND detail::jsonb ->> 'ngay' IS NOT NULL
   GROUP BY 1, 2
), dat AS (
  SELECT check_name, ngay, ngay - (row_number() OVER (PARTITION BY check_name ORDER BY ngay))::int AS nhom
    FROM dong WHERE dat
), chuoi AS (
  SELECT check_name, count(*) AS dai, min(ngay) AS tu, max(ngay) AS den FROM dat GROUP BY check_name, nhom
)
SELECT c.check_name, coalesce(max(ch.dai), 0)::int AS chuoi_dai_nhat,
       (array_agg(ch.den ORDER BY ch.dai DESC, ch.den DESC))[1] AS den_ngay
  FROM (VALUES ('do2-gan-dung'), ('do2-tach-nham'), ('do2-gop-nham'), ('do2-tre-ngung-rao')) c(check_name)
  LEFT JOIN chuoi ch USING (check_name)
 GROUP BY c.check_name
 ORDER BY c.check_name;
