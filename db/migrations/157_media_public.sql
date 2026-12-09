-- 157_media_public.sql — AC1 anh-tin-cong-khai vòng 1: ảnh đầu công khai của tin.
-- Thiết kế: docs/superpowers/specs/2026-12-02-anh-tin-cong-khai-design.md §3.1 · hợp đồng _acceptance/anh-tin-cong-khai (AC-1).
-- RESO: media_public theo khuôn cột của PB4 (đã ký) — MediaKey (khoá mờ), OriginatingSystemName (mã S0x), ResourceRecordKey,
-- Order, đối tượng trong thùng, cỡ ảnh. Trục media_check_result local — sáu điều kiện ở pipeline/mappings.yaml.
-- Số 157 do giám sát cấp 02/12. Chạy lại an toàn.
-- media_public LÊN CLOUD (FILL của sync-cloud, DDL catch-up docs/ops/; áp cloud sau Cổng Bằng chứng — Hỏi-1): không cột nào mang URL,
-- tên miền hay tên nguồn; khoá và tên tệp là 16 byte ngẫu nhiên, không suy được từ tin, nội dung hay URL.
-- media_anh_kiem KHÔNG sync cloud (sổ kiểm của cổng ảnh, chỉ máy thu — Hỏi-5 Mạnh 02/12).
-- Lùi: _acceptance/anh-tin-cong-khai/ap-may-thu/157-lui.sql.

CREATE TABLE IF NOT EXISTS media_public (
  media_key               text PRIMARY KEY
    CONSTRAINT media_public_key_mo CHECK (media_key ~ '^[A-Za-z0-9_-]{22}$'),
  originating_system_name text NOT NULL
    CONSTRAINT media_public_ma_nguon CHECK (originating_system_name ~ '^S[0-9]{2}$'),
  resource_record_key     text NOT NULL
    CONSTRAINT media_public_offer_fk REFERENCES sale_offer_records (offer_id),
  media_order             integer NOT NULL
    CONSTRAINT media_public_order_nonneg CHECK (media_order >= 0),
  object_key              text NOT NULL
    CONSTRAINT media_public_object_key CHECK (object_key ~ '^[A-Za-z0-9_-]{8,128}\.webp$'),
  image_width             integer NOT NULL CONSTRAINT media_public_width CHECK (image_width > 0),
  image_height            integer NOT NULL CONSTRAINT media_public_height CHECK (image_height > 0),
  created_at              timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT media_public_mot_anh UNIQUE (originating_system_name, resource_record_key, media_order)
);

CREATE TABLE IF NOT EXISTS media_anh_kiem (
  media_key        text PRIMARY KEY CONSTRAINT media_anh_kiem_media_fk REFERENCES media (media_key),
  noi_dung_sha256  text CONSTRAINT media_anh_kiem_sha CHECK (noi_dung_sha256 IS NULL OR noi_dung_sha256 ~ '^[0-9a-f]{64}$'),
  ket_qua          text NOT NULL
    CONSTRAINT media_anh_kiem_ket_qua CHECK (ket_qua IN ('cong_khai', 'giay_to', 'lo_nguon', 'loi_doc', 'loi_model', 'qua_nho')),
  loai_anh         text,
  lo_nguon         boolean,
  quote            text,
  model            text,
  run_id           text,
  checked_at       timestamptz NOT NULL DEFAULT now(),
  public_media_key text CONSTRAINT media_anh_kiem_public_fk REFERENCES media_public (media_key)
);
CREATE INDEX IF NOT EXISTS media_anh_kiem_sha_idx ON media_anh_kiem (noi_dung_sha256);

INSERT INTO ref_lookup (lookup_name, lookup_value, standard_lookup_value, label_vi, is_local, sort_order) VALUES
  ('media_check_result', 'cong_khai', NULL, 'Công khai', true, 1),
  ('media_check_result', 'giay_to', NULL, 'Giấy tờ', true, 2),
  ('media_check_result', 'lo_nguon', NULL, 'Lộ dấu nguồn', true, 3),
  ('media_check_result', 'loi_doc', NULL, 'Lỗi đọc tệp', true, 4),
  ('media_check_result', 'loi_model', NULL, 'Lỗi model', true, 5),
  ('media_check_result', 'qua_nho', NULL, 'Ảnh quá nhỏ', true, 6)
ON CONFLICT (lookup_name, lookup_value) DO UPDATE SET standard_lookup_value = EXCLUDED.standard_lookup_value,
  label_vi = EXCLUDED.label_vi, is_local = EXCLUDED.is_local, sort_order = EXCLUDED.sort_order;

INSERT INTO ref_field_lookup (table_name, column_name, lookup_name) VALUES
  ('media_anh_kiem', 'ket_qua', 'media_check_result')
ON CONFLICT (table_name, column_name) DO UPDATE SET lookup_name = EXCLUDED.lookup_name;
