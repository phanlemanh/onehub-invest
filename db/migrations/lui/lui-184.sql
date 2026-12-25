-- lui-184.sql — lùi 184_loai_hinh_dat_nhom_land.sql (PB44 dat-tra-nhom-land): trả giá trị chuẩn cũ của dòng property_type · land.
-- Chỉ chạy trên DB máy thu hay DB thử. Lùi DB cùng lúc với lùi sổ pipeline/mappings.yaml, không thì vocab.mjs --check-db đỏ.

INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('property_type', 'land', 'UnimprovedLand', 'Đất', false, 3)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value
WHERE ref_lookup.standard_lookup_value IS DISTINCT FROM EXCLUDED.standard_lookup_value;
