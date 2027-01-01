-- dem-doc-lap.sql — DA80: đếm độc lập với mã của lệnh và của trang, chỉ đọc. Chỉ in đuôi mã dự án và số đếm.
SET default_transaction_read_only = on;
SET statement_timeout = '120s';
-- 1. Ô «Chưa vào danh bạ»: mã S16 mới nhất nằm ở đúng một toà, chưa có bí danh căn, không mơ hồ toà. «hôm nay» chỉ xét lần thu mới nhất của cả nguồn.
WITH lan AS MATERIALIZED (
  SELECT x.snapshot_id, row_number() OVER (ORDER BY s.collected_at DESC NULLS LAST, x.snapshot_id DESC) AS lan
    FROM (SELECT DISTINCT snapshot_id FROM stg_s16_can_chi_tiet) x JOIN airbnb_snapshots s USING (snapshot_id)
), ma AS MATERIALIZED (
  SELECT c.du_an, upper(btrim(c.ma_can)) AS ma, l.lan, count(DISTINCT c.toa) AS toa FROM stg_s16_can_chi_tiet c JOIN lan l USING (snapshot_id) GROUP BY 1, 2, 3
), moi AS MATERIALIZED (
  SELECT m.* FROM ma m JOIN (SELECT du_an, ma, min(lan) AS lan FROM ma GROUP BY 1, 2) n USING (du_an, ma, lan)
), bd AS MATERIALIZED (SELECT value, bool_or(object_key LIKE 'unt\_%') AS can FROM registry_aliases WHERE source = 'S16' AND kind = 'ma_nguon' AND retired_at IS NULL GROUP BY value),
hien AS (SELECT DISTINCT split_part(value, '/', 1) AS du_an FROM bd WHERE NOT can),
mh AS MATERIALIZED (SELECT du_an || '/' || ma_can AS k FROM v_s16_can WHERE mo_ho)
SELECT '1 ô ' || regexp_replace(m.du_an, '^[a-z0-9]+-', '', 'i') AS muc, count(*) FILTER (WHERE m.lan = 1) AS hom_nay, count(*) AS theo_ma
  FROM moi m JOIN hien h USING (du_an) LEFT JOIN bd b ON b.value = m.du_an || '/' || m.ma AND b.can LEFT JOIN mh ON mh.k = m.du_an || '/' || m.ma
 WHERE m.toa = 1 AND b.value IS NULL AND mh.k IS NULL GROUP BY m.du_an ORDER BY 1;
-- 2. S08 ở dự án đã nối: mã từng thấy, mã còn ở lần thu mới nhất của dự án, mã đã rời.
WITH t AS MATERIALIZED (SELECT project_id, upper(btrim(product_code)) AS ma, snapshot_id, max(coalesce(fetched_at, captured_at)) AS luc FROM stg_s08_inventory GROUP BY 1, 2, 3),
da AS (SELECT project_id, snapshot_id, rank() OVER (PARTITION BY project_id ORDER BY max(luc) DESC, snapshot_id DESC) AS r FROM t GROUP BY 1, 2),
noi AS (SELECT project_id FROM s08_project_links WHERE status = 'noi' UNION SELECT source_project_id FROM project_links WHERE source = 'S08' AND status = 'noi')
SELECT '2 mã S08 từng thấy | còn ở bảng hàng | đã rời', count(DISTINCT (project_id, ma)), count(DISTINCT (project_id, ma)) FILTER (WHERE r = 1),
       count(DISTINCT (project_id, ma)) - count(DISTINCT (project_id, ma)) FILTER (WHERE r = 1)
  FROM t JOIN da USING (project_id, snapshot_id) WHERE project_id IN (SELECT project_id FROM noi);
