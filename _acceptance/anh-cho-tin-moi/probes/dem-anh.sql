-- dem-anh.sql — AC7: đếm tin và ảnh trên bản chép DB máy thu. Chỉ số đếm, không chữ bài, không tên nguồn.
\echo == 0 giờ bản chép
SELECT shobj_description(oid,'pg_database')::json->>'chep_luc' AS chep_luc FROM pg_database WHERE datname=current_database();
\set T 'WITH ta AS MATERIALIZED (SELECT offer_id FROM s03_image_offer_ids), t AS MATERIALIZED (SELECT o.offer_id, o.kind, o.post_ids, (SELECT min(p.captured_at) FROM stg_zalo_posts p WHERE p.post_id = ANY(o.post_ids)) AS vao, o.offer_id IN (SELECT offer_id FROM ta) AS tin_anh FROM sale_offers o WHERE o.source = \'S03\'), m AS MATERIALIZED (SELECT x.resource_record_key AS offer_id, count(*) AS n, count(x.local_file) AS n_tep, count(k.media_key) FILTER (WHERE k.ket_qua <> \'loi_model\') AS n_xet, count(*) FILTER (WHERE k.ket_qua=\'cong_khai\') AS n_sach FROM media x LEFT JOIN media_anh_kiem k ON k.media_key=x.media_key WHERE x.originating_system_name=\'S03\' GROUP BY 1), pb AS MATERIALIZED (SELECT resource_record_key AS offer_id, count(*) n FROM media_public GROUP BY 1) '
\echo == 1 tin S03 đang rao, theo lúc vào máy so với 16:17Z 18/12
:T SELECT CASE WHEN tin_anh THEN 'chỉ có ảnh' ELSE 'có chữ' END AS loai, kind, CASE WHEN vao > '2026-12-18 16:17Z' THEN 'sau 18/12' WHEN vao IS NULL THEN 'không rõ' ELSE 'trước' END AS luc, count(*) AS tin, count(m.offer_id) AS co_anh_goc, count(*) FILTER (WHERE m.n_tep>0) AS co_tep, count(pb.offer_id) AS da_cong_khai, count(*) FILTER (WHERE m.n_tep>0 AND pb.offer_id IS NULL AND coalesce(m.n_xet,0)=0) AS thieu_chua_xet, count(*) FILTER (WHERE m.n_tep>0 AND pb.offer_id IS NULL AND m.n_xet>0) AS da_xet_khong_anh, sum(m.n_tep) AS so_tep FROM t LEFT JOIN m USING (offer_id) LEFT JOIN pb USING (offer_id) GROUP BY 1,2,3 ORDER BY 1,2,3;
\echo == 2 số ảnh có tệp mỗi tin (có chữ), sau 18/12
:T SELECT count(*) tin, round(avg(n_tep),2) tb, percentile_cont(ARRAY[0.5,0.9,0.99]) WITHIN GROUP (ORDER BY n_tep) p50_90_99, max(n_tep), round(avg(least(n_tep,8)),2) tb_tran8, sum(least(n_tep,8)) lan_xet_tran8, count(*) FILTER (WHERE n_tep>8) tin_qua_8 FROM t JOIN m USING(offer_id) WHERE NOT tin_anh AND n_tep>0 AND vao>'2026-12-18 16:17Z';
\echo == 2b như trên, mọi tin có chữ
:T SELECT count(*) tin, round(avg(n_tep),2) tb, sum(least(n_tep,8)) lan_xet_tran8, count(*) FILTER (WHERE n_tep>8) tin_qua_8 FROM t JOIN m USING(offer_id) WHERE NOT tin_anh AND n_tep>0;
\echo == 3 tin có chữ vào máy theo ngày (giờ VN)
:T SELECT (vao AT TIME ZONE 'Asia/Ho_Chi_Minh')::date ngay, count(*) tin, count(*) FILTER (WHERE n_tep>0) co_tep, sum(least(coalesce(n_tep,0),8)) anh_tran8, count(pb.offer_id) cong_khai FROM t LEFT JOIN m USING(offer_id) LEFT JOIN pb USING(offer_id) WHERE NOT tin_anh AND vao>'2026-12-16' GROUP BY 1 ORDER BY 1;
\echo == 4 kết quả cổng ảnh
SELECT ket_qua, count(*) anh, count(DISTINCT noi_dung_sha256) noi_dung, min(checked_at), max(checked_at) FROM media_anh_kiem GROUP BY 1 ORDER BY 2 DESC;
\echo == 5 ảnh công khai đã rời tin (so theo KHOÁ; số so theo nội dung, đúng luật ghép, ở dem-dung-tin.mjs)
SELECT count(*) dong, count(*) FILTER (WHERE o.offer_id IS NULL) tin_nghi, count(*) FILTER (WHERE o.offer_id IS NOT NULL AND k.media_key IS NULL) mat_so_kiem,
 count(*) FILTER (WHERE o.offer_id IS NOT NULL AND k.media_key IS NOT NULL AND m.media_key IS NULL) anh_khong_con,
 count(*) FILTER (WHERE o.offer_id IS NOT NULL AND m.media_key IS NOT NULL AND m.resource_record_key<>p.resource_record_key) anh_sang_tin_khac,
 count(*) FILTER (WHERE o.offer_id IS NOT NULL AND m.resource_record_key=p.resource_record_key AND m.media_order<>p.media_order) doi_thu_tu,
 count(DISTINCT p.object_key) tep
FROM media_public p LEFT JOIN sale_offers o ON o.offer_id=p.resource_record_key LEFT JOIN media_anh_kiem k ON k.public_media_key=p.media_key LEFT JOIN media m ON m.media_key=k.media_key;
\echo == 6 căn cứ của ảnh bị loại vì lộ dấu nguồn: có biến thể tên nguồn trong sổ hay không
SELECT table_name, string_agg(column_name||':'||data_type,',' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_name IN ('source_registry','source_names','source_name_entries','source_name_aliases') GROUP BY 1;
\echo == 7 tiền cổng ảnh
SELECT at::date ngay, count(*) loi_goi, count(*) FILTER (WHERE NOT ok) loi, round(avg(input_tokens)) vao, round(avg(output_tokens)) ra, percentile_cont(ARRAY[0.5,0.9]) WITHIN GROUP (ORDER BY latency_ms) ms FROM ai_calls WHERE viec='cong-anh-cong-khai' GROUP BY 1 ORDER BY 1;
SELECT ngay, round(sum(coalesce(chi_usd,giu_usd)),2) usd FROM ai_spend WHERE ngay>='2026-12-20' GROUP BY 1 ORDER BY 1;
