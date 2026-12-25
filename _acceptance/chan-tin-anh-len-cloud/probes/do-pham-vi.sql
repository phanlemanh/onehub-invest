-- HT69 S1: số dòng của tin đọc từ ảnh ở mỗi bảng con lên cloud. CHỈ ĐỌC, chỉ in số đếm. Chạy trên bản chép DB máy thu ở M5:
--   docker exec -i -e PGPASSWORD=oneinvest one-invest-db psql -h localhost -U oneinvest -d oneinvest_may_thu -At < do-pham-vi.sql
\set ON_ERROR_STOP on
SET default_transaction_read_only = on;
SET statement_timeout = '110s';
BEGIN READ ONLY;
SELECT 'moc_du_lieu', max(at) FROM ops_audit;
SELECT 'tin_anh_song', count(*) FROM s03_image_offer_ids;
SELECT 'media_public: dong | dong tin anh | tep cua tin anh | tep dung chung voi tin khac', count(*), count(*) FILTER (WHERE a),
       count(DISTINCT object_key) FILTER (WHERE a),
       count(DISTINCT object_key) FILTER (WHERE a AND object_key IN (SELECT object_key FROM media_public WHERE resource_record_key NOT IN (SELECT offer_id FROM s03_image_offer_ids)))
  FROM (SELECT object_key, resource_record_key IN (SELECT offer_id FROM s03_image_offer_ids) AS a FROM media_public) t;
SELECT 'offer_area_band', count(*), count(*) FILTER (WHERE offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) FROM offer_area_band WHERE offer_id IN (SELECT offer_id FROM sale_offers);
SELECT 'offer_registry_link', count(*), count(*) FILTER (WHERE offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) FROM offer_registry_link WHERE offer_id IN (SELECT offer_id FROM sale_offers);
SELECT 'offer_price_rank', count(*), count(*) FILTER (WHERE offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) FROM offer_price_rank WHERE offer_id IN (SELECT offer_id FROM sale_offers);
SELECT 'property_offers', count(*), count(*) FILTER (WHERE offer_id IN (SELECT offer_id FROM s03_image_offer_ids)) FROM property_offers WHERE offer_id IN (SELECT offer_id FROM sale_offers);
SELECT 'nguoi ban chi co tin anh', count(*) FROM sellers WHERE phone_hash IN (SELECT seller_phone_hash FROM sale_offers WHERE seller_phone_hash IS NOT NULL
  GROUP BY 1 HAVING bool_and(offer_id IN (SELECT offer_id FROM s03_image_offer_ids)));
SELECT 'dq_check_results nhac ma tin anh', count(*) FROM dq_check_results d WHERE EXISTS (SELECT 1 FROM s03_image_offer_ids i WHERE position(i.offer_id in row_to_json(d)::text) > 0);
SELECT 'project_public_profiles nhac ma tin anh', count(*) FROM project_public_profiles d WHERE EXISTS (SELECT 1 FROM s03_image_offer_ids i WHERE position(i.offer_id in row_to_json(d)::text) > 0);
SELECT 'tin anh co anh ma chua co dong media_public', count(DISTINCT i.offer_id) FROM s03_image_offer_ids i JOIN media m ON m.resource_record_key = i.offer_id
 WHERE NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = i.offer_id);
SELECT 'trong do, chua xet anh nao', count(*) FROM (SELECT i.offer_id FROM s03_image_offer_ids i JOIN media m ON m.resource_record_key = i.offer_id
  LEFT JOIN media_anh_kiem k ON k.media_key = m.media_key WHERE NOT EXISTS (SELECT 1 FROM media_public p WHERE p.resource_record_key = i.offer_id)
  GROUP BY 1 HAVING count(k.media_key) = 0) t;
ROLLBACK;
