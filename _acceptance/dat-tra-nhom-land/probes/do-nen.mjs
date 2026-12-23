// do-nen.mjs — đếm ai đang mang loại đất trên bản chép DB máy thu (PB44 đất trả nhóm Land). Chỉ in số, không in chữ tin.
import { hoi } from "./doc-ban-chep.mjs";
const AN = "('S02','S08')"; // SOURCE_HIDDEN của data-api/src/contract/vocab.generated.ts
const in_ = (ten, sql) => { console.log(`\n# ${ten}`); for (const d of hoi(sql)) console.log("  " + d); };

in_("mốc bản chép (tin thấy sau cùng)", "SELECT max(last_seen)::text FROM sale_offers;");
in_("mọi tin API trả: loại tin|loại hình|số tin", `SELECT kind, coalesce(property_type,'(trống)'), count(*) FROM sale_offers WHERE kind IN ('sale','rent_lt') AND source NOT IN ${AN} GROUP BY 1,2 ORDER BY 1,3 DESC;`);
in_("tin đất: loại tin|nguồn|số tin", `SELECT kind, source, count(*) FROM sale_offers WHERE property_type='land' AND kind IN ('sale','rent_lt') GROUP BY 1,2 ORDER BY 1,3 DESC;`);
in_("tin bán đất theo trạng thái|số tin", `SELECT coalesce(offer_status,'(trống)'), count(*) FROM sale_offers WHERE property_type='land' AND kind='sale' AND source NOT IN ${AN} GROUP BY 1 ORDER BY 2 DESC;`);
in_("tin bán đất trong bộ lọc giá tốt từ 5% (bảng hạng)", `SELECT count(*) FROM offer_price_rank r JOIN sale_offers o USING (offer_id) WHERE o.property_type='land' AND o.kind='sale' AND o.source NOT IN ${AN} AND r.duoi_trung_vi_pct >= 5;`);
in_("căn trong danh bạ: loại hình|số căn (registry_units, đường /v1/properties)", "SELECT coalesce(property_type,'(trống)'), count(*) FROM registry_units GROUP BY 1 ORDER BY 2 DESC;");
in_("phát biểu loại đất trên Unit (kể cả đã rút)", "SELECT count(*) FROM field_assertions WHERE resource_name='Unit' AND field='property_type' AND value='land';");
in_("bảng tra ref_lookup, trục loại hình: mã|giá trị chuẩn|nhãn|riêng", "SELECT lookup_value, coalesce(standard_lookup_value,'(trống)'), label_vi, is_local FROM ref_lookup WHERE lookup_name='property_type' ORDER BY sort_order;");
in_("cột chữ của sale_offers", "SELECT string_agg(column_name, ', ' ORDER BY ordinal_position) FROM information_schema.columns WHERE table_name='sale_offers' AND table_schema='public';");
in_("view, hàm trong DB có nhắc standard_lookup_value", "SELECT 'view '||viewname FROM pg_views WHERE definition ILIKE '%standard_lookup_value%' UNION ALL SELECT 'hàm '||proname FROM pg_proc WHERE prokind='f' AND prosrc ILIKE '%standard_lookup_value%';");
