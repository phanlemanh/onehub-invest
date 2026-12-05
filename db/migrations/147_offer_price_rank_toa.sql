-- 147_offer_price_rank_toa.sql — CG11 gia-tot-cap-toa: hạng giá cấp toà và cấp phân khu của tin S03 gắn toà hay vùng.
-- _acceptance/gia-tot-cap-toa/ (design §3 D1–D5, §4) · số 147 do sổ của phiên giám sát cấp 01/12.
-- Bảng RIÊNG (lối B, GS chốt 01/12): offer_price_rank (104) giữ nguyên dòng cấp dự án/phường; mỗi tin có tối đa một dòng ở
-- đây. Ghi bởi pipeline/xep-hang-gia.mjs (sql/424_offer-price-rank-toa.sql), xoá trọn rồi chèn, cùng giao dịch với 422.
-- Luật «giá tốt» 09/11 (ROADMAP §3 mục 42): nhóm từ 10 phiếu; nhãn khi ≤ p20 và dưới trung vị từ 5%; mỗi căn một phiếu; tầng
-- là bộ lọc, không chia nhóm (cột tang chỉ để lọc).
--   cap      'toa' (nut = building_key) · 'phan_khu' (nut = asset_nodes.id của subzone) · NULL (dòng lùi không số)
--   ly_do    'toa-duoi-10' (tin toà so ở phân khu) · 'toa-pk-duoi-10' (toà và phân khu đều dưới 10: trang đọc hạng dự án)
-- Bảng tính sẵn nội bộ, không phải field dữ liệu tin: không thêm field RESO. Chỉ ở máy thu — KHÔNG sync cloud
-- (pipeline/sync-cloud.mjs không đổi; DDL cloud cần lời riêng của Mạnh). Không chứa PII.
-- Áp lại được. Lùi: DROP TABLE IF EXISTS offer_price_rank_toa;

CREATE TABLE IF NOT EXISTS offer_price_rank_toa (
  offer_id          text PRIMARY KEY REFERENCES sale_offer_records (offer_id) ON DELETE CASCADE,
  kind              text NOT NULL,
  property_type     text,
  bedrooms          integer,
  thuoc             text,
  gia_tri           numeric,
  cap               text,
  nut               text,
  building_key      text,
  subzone_node_id   bigint,
  pn_nhom           integer,
  pn_lui            boolean NOT NULL DEFAULT false,
  n                 integer,
  trung_vi          numeric,
  p20               numeric,
  hang_pct          numeric(5,1),
  duoi_trung_vi_pct numeric(7,1),
  nhan              text,
  ly_do             text,
  tang              integer,
  tang_nguon        text,
  computed_at       timestamptz NOT NULL DEFAULT now(),
  run_id            text NOT NULL
);

ALTER TABLE offer_price_rank_toa DROP CONSTRAINT IF EXISTS offer_price_rank_toa_cap_check;
ALTER TABLE offer_price_rank_toa ADD CONSTRAINT offer_price_rank_toa_cap_check
  CHECK (cap IS NULL OR cap IN ('toa', 'phan_khu'));
ALTER TABLE offer_price_rank_toa DROP CONSTRAINT IF EXISTS offer_price_rank_toa_thuoc_check;
ALTER TABLE offer_price_rank_toa ADD CONSTRAINT offer_price_rank_toa_thuoc_check
  CHECK (thuoc IS NULL OR thuoc IN ('gia-m2', 'gia-thang-pn'));
ALTER TABLE offer_price_rank_toa DROP CONSTRAINT IF EXISTS offer_price_rank_toa_nhan_check;
ALTER TABLE offer_price_rank_toa ADD CONSTRAINT offer_price_rank_toa_nhan_check
  CHECK (nhan IS NULL OR nhan = 'gia-tot');
ALTER TABLE offer_price_rank_toa DROP CONSTRAINT IF EXISTS offer_price_rank_toa_ly_do_check;
ALTER TABLE offer_price_rank_toa ADD CONSTRAINT offer_price_rank_toa_ly_do_check
  CHECK (ly_do IS NULL OR ly_do IN ('toa-duoi-10', 'toa-pk-duoi-10'));
ALTER TABLE offer_price_rank_toa DROP CONSTRAINT IF EXISTS offer_price_rank_toa_tang_nguon_check;
ALTER TABLE offer_price_rank_toa ADD CONSTRAINT offer_price_rank_toa_tang_nguon_check
  CHECK (tang_nguon IS NULL OR tang_nguon IN ('danh-ba', 'tin'));

CREATE INDEX IF NOT EXISTS offer_price_rank_toa_nut_idx ON offer_price_rank_toa (cap, nut);

COMMENT ON TABLE offer_price_rank_toa IS
  'CG11: hạng giá cấp toà/phân khu của tin S03 gắn toà hay vùng (một dòng mỗi tin, bảng riêng cạnh offer_price_rank); ghi bởi pipeline/xep-hang-gia.mjs (424)';
