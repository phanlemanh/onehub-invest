-- kiem-sau.sql — kiểm sau khi áp 162 lên DB máy thu (chỉ SELECT). Chạy: psql -At -f kiem-sau.sql
SELECT 'phat_bieu_nut=' || count(*) FROM field_assertions WHERE resource_name IN ('Subdivision', 'Complex');
SELECT 'legal_note=' || count(*) FROM asset_nodes WHERE meta ? 'legal_note';
SELECT 'audit_legal_note=' || count(*) FROM ops_audit WHERE action = 'asset_nodes:go-legal-note';
SELECT 'nut_dang_dung=' || count(*) FROM asset_nodes WHERE meta ->> 'nghi' IS DISTINCT FROM 'true';
SELECT 'dong_view=' || count(*) FROM v_project_attributes;
SELECT 'o_co_gia_tri=' || count(*) FROM v_node_attributes;
SELECT 'truong_trong_so=' || count(*) FROM ref_lookup WHERE lookup_name = 'assertion_field';
SELECT 'ma_bay_truc=' || count(*) FROM ref_lookup WHERE lookup_name IN ('project_scale', 'sales_status', 'land_use_term',
  'delivery_standard', 'development_status', 'common_interest', 'documents_available');
SELECT 'bam_phat_bieu_cu=' || md5(string_agg(md5(f::text), '' ORDER BY id)) FROM field_assertions f WHERE resource_name NOT IN ('Subdivision', 'Complex');
