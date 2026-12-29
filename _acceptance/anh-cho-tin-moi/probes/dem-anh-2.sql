-- dem-anh-2.sql — AC7: đếm chéo độc lập (không CTE dùng chung), và phân nhóm ảnh đã rời tin.
\echo == A số dòng media một tin và số tệp khác nhau (tin có chữ, bài đầu vào máy sau 16:17Z 18/12)
SELECT count(DISTINCT o.offer_id) tin, count(*) dong_media, count(m.local_file) co_tep, count(DISTINCT (o.offer_id, m.local_file)) tep_khac_nhau
FROM sale_offers o JOIN media m ON m.resource_record_key=o.offer_id
WHERE o.source='S03' AND m.local_file IS NOT NULL AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)
 AND (SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) > '2026-12-18 16:17Z';
\echo == B theo ngày
SELECT ngay, count(*) tin, sum(n) tep, sum(least(n,8)) tran8, round(avg(n),2) tb FROM (
 SELECT o.offer_id, ((SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) AT TIME ZONE 'Asia/Ho_Chi_Minh')::date ngay, (SELECT count(*) FROM media m WHERE m.resource_record_key=o.offer_id AND m.local_file IS NOT NULL) n
 FROM sale_offers o WHERE o.source='S03' AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)) x WHERE ngay>='2026-12-19' AND n>0 GROUP BY 1 ORDER BY 1;
\echo == C tin mọi ảnh đã xét đều bị loại: còn ảnh sau lượt thứ ba không
SELECT count(*) tin, count(*) FILTER (WHERE n>3) con_anh_chua_xet, count(*) FILTER (WHERE n=1) chi_mot_anh FROM (
 SELECT o.offer_id, (SELECT count(*) FROM media m WHERE m.resource_record_key=o.offer_id AND m.local_file IS NOT NULL) n FROM sale_offers o
 WHERE o.source='S03' AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids) AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key=o.offer_id)
 AND EXISTS (SELECT 1 FROM media m JOIN media_anh_kiem k USING(media_key) WHERE m.resource_record_key=o.offer_id)) x;
\echo == D ảnh công khai mà dòng ảnh gốc không còn, tin còn sống
SELECT count(*) dong, count(*) FILTER (WHERE n=0) tin_het_anh, count(*) FILTER (WHERE n>0) tin_con_anh_khac FROM (
 SELECT p.media_key, (SELECT count(*) FROM media m WHERE m.resource_record_key=p.resource_record_key AND m.local_file IS NOT NULL) n
 FROM media_public p JOIN sale_offers o ON o.offer_id=p.resource_record_key JOIN media_anh_kiem k ON k.public_media_key=p.media_key
 WHERE NOT EXISTS (SELECT 1 FROM media m WHERE m.media_key=k.media_key)) x;
\echo == E vị trí ảnh đã xét
SELECT m.media_order, k.ket_qua, count(*) FROM media_anh_kiem k JOIN media m USING(media_key) WHERE m.media_order<6 GROUP BY 1,2 ORDER BY 1,2;
\echo == F nội dung dùng chung: một tệp công khai đứng ở mấy tin
SELECT n AS so_tin, count(*) tep FROM (SELECT object_key, count(*) n FROM media_public GROUP BY 1) x GROUP BY 1 ORDER BY 1 LIMIT 12;
