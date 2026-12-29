-- dem-anh-4.sql — AC7: vì sao tin cũ chưa có dòng kiểm nào; tuổi tệp; ảnh S01, S06; tin chỉ có ảnh.
\echo == G tin có chữ, có tệp, chưa ảnh nào được xét, bài đầu trước 18/12: giờ tin vào kho và giờ dòng ảnh
WITH x AS MATERIALIZED (SELECT o.offer_id, o.first_seen, (SELECT first_seen FROM sale_offer_records r WHERE r.offer_id=o.offer_id) fs,
  (SELECT max(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) bai_cuoi, (SELECT count(*) FROM unnest(o.post_ids)) so_bai
 FROM sale_offers o WHERE o.source='S03' AND o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids)
 AND (SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id=ANY(o.post_ids)) <= '2026-12-18 16:17Z'
 AND EXISTS (SELECT 1 FROM media m WHERE m.resource_record_key=o.offer_id AND m.local_file IS NOT NULL)
 AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key=o.offer_id)
 AND NOT EXISTS (SELECT 1 FROM media m JOIN media_anh_kiem k USING(media_key) WHERE m.resource_record_key=o.offer_id))
SELECT count(*) tin, count(*) FILTER (WHERE bai_cuoi > '2026-12-18 16:17Z') co_bai_moi_hon, count(*) FILTER (WHERE so_bai>1) nhieu_bai,
 (SELECT count(DISTINCT x.offer_id) FROM x JOIN stg_zalo_posts p ON p.post_id = ANY(SELECT unnest(o.post_ids) FROM sale_offers o WHERE o.offer_id=x.offer_id)
   CROSS JOIN LATERAL jsonb_array_elements(CASE WHEN jsonb_typeof(p.media_files)='array' THEN p.media_files ELSE '[]' END) e JOIN media_anh_kiem k ON k.noi_dung_sha256=e->>'sha256') noi_dung_da_xet FROM x;
\echo == H ảnh theo nguồn, tin đang chào
SELECT o.source, count(DISTINCT o.offer_id) tin, count(DISTINCT m.resource_record_key) tin_co_anh, count(m.local_file) tep FROM sale_offers o LEFT JOIN media m ON m.resource_record_key=o.offer_id GROUP BY 1 ORDER BY 1;
SELECT count(*) can_s01, count(*) FILTER (WHERE jsonb_typeof(to_jsonb(photo_urls))='array' AND jsonb_array_length(to_jsonb(photo_urls))>0) co_anh FROM listings;
\echo == I loại ở ảnh đầu, tin chỉ có một ảnh, theo lý do
SELECT k.ket_qua, count(DISTINCT m.resource_record_key) tin FROM media m JOIN media_anh_kiem k USING(media_key) JOIN sale_offers o ON o.offer_id=m.resource_record_key
 WHERE o.offer_id NOT IN (SELECT offer_id FROM s03_image_offer_ids) AND NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key=o.offer_id) GROUP BY 1 ORDER BY 2 DESC;
