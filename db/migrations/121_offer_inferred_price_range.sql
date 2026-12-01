-- 121_offer_inferred_price_range.sql — CG16 khoang-gia-m2-suy-ra: khoảng giá/m² suy ra cho tin thiếu m² và sổ kiểm ngược nhãn.
-- docs/superpowers/specs/2026-11-19-khoang-gia-m2-suy-ra-design.md §2 · _acceptance/khoang-gia-m2-suy-ra/ (Mạnh duyệt 19/11).
-- Khoảng giá/m² = giá ÷ [p90, p10] của dải dự án × PN (project_area_band, 106). Phát biểu «suy ra» riêng (ROADMAP §3 mục 50,
-- sửa 19/11 CG16): KHÔNG ghi đè sale_offer_records.area_m2, KHÔNG đổi offer_price_rank, KHÔNG vào thước hay hạng phần trăm; nhãn
-- «Giá tốt · suy ra» là ngoại lệ có tên của luật «dải không chia giá khi chấm». Bước ghi: pipeline/xep-hang-gia.mjs chạy
-- pipeline/sql/425_khoang_gia_suy_ra.sql cùng giao dịch sau 421/422/423 (xoá trọn rồi chèn); sổ kiểm ngược mỗi lượt một dòng.
-- Chỉ máy thu: KHÔNG sync cloud (không trong FILL của pipeline/sync-cloud.mjs). App đọc khi bảng có mặt, thiếu bảng thì bỏ lặng.
-- Áp lại được. Áp lên DB máy thu đi cùng chữ ký Cổng Bằng chứng theo _acceptance/khoang-gia-m2-suy-ra/ap-may-thu.md.
-- Lùi: DROP TABLE IF EXISTS offer_inferred_price_range, inferred_label_backtest;

CREATE TABLE IF NOT EXISTS offer_inferred_price_range (
  offer_id           text        PRIMARY KEY,
  kind               text        NOT NULL,                -- 'sale' | 'rent_lt'
  project_node_id    bigint      NOT NULL,                -- asset_nodes.id của dự án (offer_project, mot_du_an)
  bedrooms           integer     NOT NULL,
  area_p10           numeric,                             -- m², dải dự án × PN (project_area_band)
  area_p90           numeric,
  area_n             integer,                             -- số mẫu (căn) của dải
  price_perm2_low    numeric,                             -- giá ÷ p90 (đầu rẻ)
  price_perm2_high   numeric,                             -- giá ÷ p10 (đầu đắt)
  pn_nhom            integer,                             -- nhóm so cấp dự án × PN dựng từ m² thật (offer_price_rank)
  n                  integer,
  trung_vi           numeric,
  p20                numeric,
  duoi_trung_vi_pct  numeric,                             -- mức dưới trung vị ở đầu đắt, %
  dat_nguong         boolean     NOT NULL,                -- đạt ngưỡng Căn giá tốt trước công tắc kiểm ngược
  nhan               text,                                -- 'gia-tot-suy-ra' | NULL (sau công tắc)
  can_xac_minh       boolean     NOT NULL DEFAULT false,
  ly_do              text,                                -- nhom-pn-duoi-10 · ngoai-khoang · khoang-chua-dat · nhan-tat-kiem-nguoc
  run_id             text        NOT NULL,                -- cùng run_id với lượt chấm offer_price_rank
  computed_at        timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE offer_inferred_price_range DROP CONSTRAINT IF EXISTS offer_inferred_price_range_nhan_check;
ALTER TABLE offer_inferred_price_range ADD CONSTRAINT offer_inferred_price_range_nhan_check
  CHECK (nhan IS NULL OR nhan = 'gia-tot-suy-ra');

CREATE INDEX IF NOT EXISTS offer_inferred_price_range_nhan_idx ON offer_inferred_price_range (kind, nhan) WHERE nhan IS NOT NULL;

COMMENT ON TABLE offer_inferred_price_range IS
  'CG16: khoảng giá/m² suy ra (giá ÷ dải dự án × PN) cho tin thiếu m²; nhãn gia-tot-suy-ra khi đầu đắt đạt ngưỡng; chỉ máy thu, không sync cloud, không chia giá khi chấm';

CREATE TABLE IF NOT EXISTS inferred_label_backtest (
  run_id       text        PRIMARY KEY,                   -- lượt chấm
  at           timestamptz NOT NULL DEFAULT now(),
  n_mau        integer     NOT NULL,                      -- tin bán S03 căn hộ có m² thật, cấp dự án × PN, có dải
  n_gan        integer     NOT NULL,                      -- số tin luật suy ra gắn nhãn khi giả như thiếu m²
  n_dung       integer     NOT NULL,                      -- trong đó tin mang gia-tot thật
  do_dung_pct  numeric,
  bat          boolean     NOT NULL                       -- n_gan >= 30 và độ đúng >= 90%
);

COMMENT ON TABLE inferred_label_backtest IS
  'CG16: sổ kiểm ngược nhãn Giá tốt · suy ra mỗi lượt chấm; bat=false thì lượt đó không tin nào mang nhãn; chỉ máy thu, không sync cloud';
