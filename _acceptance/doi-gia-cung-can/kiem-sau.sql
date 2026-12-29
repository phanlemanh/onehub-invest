-- GT6 doi-gia-cung-can: kiểm trước và sau khi áp 176 lên DB máy thu. Chỉ đọc; chạy được cả khi chưa áp.
SELECT 'cot_tin=' || count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offer_records'
   AND column_name IN ('original_list_price', 'previous_list_price', 'price_change_timestamp');
SELECT 'cot_lich_su=' || count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'history_transactional'
   AND column_name = 'originating_system_history_key';
SELECT 'chi_so=' || count(*) FROM pg_indexes WHERE schemaname = 'public' AND indexname = 'history_transactional_bai_uq';
SELECT 'cot_view=' || count(*) FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sale_offers'
   AND column_name IN ('original_list_price', 'previous_list_price', 'price_change_timestamp');
SELECT 'cong_tac_doi_gia_bat=' || count(*) FROM (SELECT detail FROM ops_audit WHERE action = 'gom-tin:doi-gia' ORDER BY id DESC LIMIT 1) x
 WHERE x.detail->>'bat' = 'true';
SELECT 'dong_lich_su_co_khoa_bai=' || count(*) FROM history_transactional h WHERE to_jsonb(h)->>'originating_system_history_key' IS NOT NULL
   AND h.field_name = 'ListPrice';
SELECT 'tin_s03_song=' || count(*) FROM sale_offer_records WHERE source = 'S03' AND retired_at IS NULL;
SELECT 'dong_lich_su_gia=' || count(*) FROM history_transactional WHERE field_name = 'ListPrice' AND change_type = 'price_change';
