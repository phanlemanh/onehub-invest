-- 184_loai_hinh_dat_nhom_land.sql — PB44 (dat-tra-nhom-land): giá trị chuẩn RESO của loại hình «Đất» trong bảng tra ref_lookup.
-- Thiết kế: docs/superpowers/specs/2026-12-24-dat-tra-nhom-land-design.md · ROADMAP §3 mục 81 · sổ gốc: pipeline/mappings.yaml.
-- RESO DD 2.1: UnimprovedLand (PropertySubType) là đất thương mại chưa xây; đất ở, đất nền đọc ở PropertyType = Land. Cùng khuôn dòng commercial.
-- Đúng một dòng đổi, đúng một cột. Áp lại được (lần hai 0 dòng). Lùi: db/migrations/lui/lui-184.sql. KHÔNG sync cloud (ref_* chỉ ở DB local).
-- Viết bằng INSERT ở cấp ngoài cùng, không UPDATE: bộ rút của pipeline/scripts/vocab-db.itest.mjs chỉ đọc câu nạp ref_*.

INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('property_type', 'land', 'Land (PropertyType)', 'Đất', false, 3)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value
WHERE ref_lookup.standard_lookup_value IS DISTINCT FROM EXCLUDED.standard_lookup_value;
