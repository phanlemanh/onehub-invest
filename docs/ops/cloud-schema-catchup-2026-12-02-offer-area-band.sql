-- cloud-schema-catchup-2026-12-02-offer-area-band.sql — GC3 dien-tich-suy-ra-len-cong: bảng offer_area_band cho cloud (Supabase).
-- Cột bằng view db/migrations/158_offer_area_band.sql của máy thu (máy thu là VIEW, cloud là BẢNG — sync-cloud chép lại mỗi lượt,
-- chỉ dòng của tin sống: CHILD_OF_LIVE). Áp CHỈ theo _acceptance/dien-tich-suy-ra-len-cong/ap.md, sau khi PR gộp, qua Management API
-- (lời Hỏi-5 của Mạnh, Cổng Phạm vi 02/12). Trước khi áp, sync-cloud bỏ qua bảng (BANG_TUY_CHON) với một dòng cảnh báo; app đọc
-- bảng bằng to_regclass nên bảng vắng thì cổng Invest như cũ. Không khoá ngoại tới bảng tin (như offer_price_rank). Áp lại được.
-- Quyền của role sync_swap ở tệp riêng cloud-grant-2026-12-02-offer-area-band-sync-swap.sql.
-- Lùi: DROP TABLE IF EXISTS offer_area_band;
CREATE TABLE IF NOT EXISTS offer_area_band (
  offer_id   text PRIMARY KEY,
  area_low   numeric NOT NULL,
  area_high  numeric NOT NULL,
  muc        text CHECK (muc IS NULL OR muc IN ('truc', 'toa', 'phan_khu')),
  n          integer,
  rule_id    text
);

REVOKE ALL ON offer_area_band FROM anon, authenticated;

COMMENT ON TABLE offer_area_band IS
  'GC3: dải diện tích suy ra theo tin (thấp, cao, mức); chép từ view offer_area_band của máy thu mỗi lượt sync';
