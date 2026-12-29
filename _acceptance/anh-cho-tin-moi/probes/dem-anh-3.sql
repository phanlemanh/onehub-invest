-- dem-anh-3.sql — AC7: số ảnh phải xét mỗi nhịp 15 phút.
\echo == độ trễ: bài vào máy cách nhau, số tin có chữ kèm ảnh mỗi nhịp 15 phút, tuần 19–25/12
SELECT count(*) nhip, max(tin) tin_max, max(anh) anh_max, percentile_cont(ARRAY[0.5,0.9,0.99]) WITHIN GROUP (ORDER BY anh) anh_p50_90_99 FROM (
 SELECT floor(extract(epoch FROM vao)/900) b, count(*) tin, sum(least(n,8)) anh FROM (
  SELECT (SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) vao, (SELECT count(*) FROM media m WHERE m.resource_record_key=o.offer_id AND m.local_file IS NOT NULL) n
  FROM sale_offers o WHERE o.source='S03' AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)) x WHERE n>0 AND vao >= '2026-12-18 17:00Z' AND vao < '2026-12-25 17:00Z' GROUP BY 1) y;
