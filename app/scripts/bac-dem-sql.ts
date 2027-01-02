// bac-dem-sql.ts — câu đếm bậc độc lập của bac-roundtrip, tách ra để test đọc đúng câu thật (DV7 AC-11).
// Câu đếm độc lập: không qua 610, data_level_units hay unit_data_level — phường → cha market bằng truy vấn con. Thang 08/11: tin trong cụm
// vẫn là đơn vị tin; định vị cấp dự án đọc thẳng nguồn chung offer_project (DV7, 105) — DB chưa áp 105 thì không tin nào
// định vị (tham số cuối false). Căn (DO5, 194): đọc thẳng offer_unit và tự tính năm trường lõi, loại nhà ghi tạm, bậc B3–B5;
// DB chưa áp 194 thì chưa có căn nào (coNoi false).

/** Tin S03/S05/S06 nằm trong một căn của thang bậc, mỗi tin một dòng (uk = mã căn). */
export const SQL_TIN_TRONG_CAN = `
    SELECT ou.unit_key AS uk, o.offer_id, o.area_id, o.property_type, o.first_seen,
           o.offer_status = 'active' AND o.last_seen >= now() - freshness_window() AS dang_chao,
           (SELECT count(*) FROM jsonb_each(o.field_provenance) e
             WHERE e.key IN ('kind', 'property_type', 'price_vnd', 'area_m2', 'area_id')
               AND (e.value ->> 'measured' = 'true' OR e.value ->> 'tier' = 'fact')) = 5 AS du_do,
           (SELECT count(*) FROM history_transactional h
             WHERE h.resource_record_key = o.offer_id AND h.change_type IN ('new_listing', 'price_change')) AS moc_gia
      FROM offer_unit ou
      JOIN units un ON un.unit_key = ou.unit_key AND un.status = 'active'
      JOIN sale_offers o ON o.offer_id = ou.offer_id
      JOIN areas a ON a.id = o.area_id AND a.region_type = 'submarket'
     WHERE o.source IN ('S03', 'S05', 'S06') AND o.kind <> '' AND o.property_type <> 'unknown' AND o.price_vnd > 0 AND o.area_m2 > 0
       AND o.offer_id NOT IN (SELECT ep.offer_id FROM enrichment_proposals ep
                               WHERE ep.field = 'property_type' AND ep.status = 'applied' AND ep.ghi_tam AND ep.offer_id IS NOT NULL)`

/** DB đã nối căn vào thang bậc chưa: dấu của migration 194 trong thân hàm đang chạy. */
export const SQL_DA_NOI_CAN = `SELECT coalesce((SELECT pg_get_functiondef(to_regprocedure('unit_data_level()')) LIKE '%194 (DO5)%'), false) AS co`

export const sqlDem = (coView: boolean, coNoi = false) => `
  WITH ${coNoi ? `trong_can AS MATERIALIZED (${SQL_TIN_TRONG_CAN}),
  ` : ""}u AS (
    SELECT 'tin_le' AS unit, o.area_id, o.property_type,
           (SELECT data_level FROM offer_data_level(o.kind, o.property_type, o.price_vnd, o.area_m2, o.area_id,
             ${coView ? "EXISTS (SELECT 1 FROM offer_project op WHERE op.offer_id = o.offer_id AND op.status = 'mot_du_an')" : "false"}))
      FROM sale_offers o
     WHERE o.source IN ('S03', 'S05', 'S06')${coNoi ? `
       AND o.offer_id NOT IN (SELECT offer_id FROM trong_can)
    UNION ALL
    SELECT 'can', (array_agg(area_id ORDER BY first_seen, offer_id))[1], (array_agg(property_type ORDER BY first_seen, offer_id))[1],
           CASE WHEN bool_or(du_do AND dang_chao) AND (count(*) >= 2 OR sum(moc_gia) >= 2) THEN 'B5' WHEN bool_or(du_do) THEN 'B4' ELSE 'B3' END
      FROM trong_can GROUP BY uk` : ""})
  SELECT coalesce((SELECT m.id FROM areas m WHERE m.id = u.area_id AND m.region_type = 'market'),   -- tin mang mã thị trường (s03-len-cong)
                  (SELECT m.id FROM areas w JOIN areas m ON m.id = w.parent_id
                    WHERE w.id = u.area_id AND m.region_type = 'market'), 'chua-ro') AS market_id,
         coalesce(property_type, 'unknown') AS property_type, unit, data_level, count(*)::int AS n
    FROM u GROUP BY 1, 2, 3, 4`
