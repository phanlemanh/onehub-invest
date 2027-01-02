-- 189_ma_nhom_cung_can.sql — GT19 gia-tot-khong-lap-can: mã nhóm các tin bán S03 đang rao cùng một căn, để màn Căn giá tốt hiện một dòng.
-- docs/superpowers/specs/2026-12-26-gia-tot-khong-lap-can-design.md §5 · _acceptance/gia-tot-khong-lap-can/
-- Giá trị là mã tin nhỏ nhất của nhóm; NULL khi tin đứng một mình. Bước ghi: pipeline/xep-hang-gia.mjs, luật ở pipeline/lib/nhom-cung-can.mjs.
-- KHÔNG phải «Gắn căn» (CONTEXT.md): không nối nhà, không nâng bậc dữ liệu. RESO DD 2.1 không có trường tương đương (pipeline/mappings.yaml, mục price_rank).
-- Áp lại được, không chạm dòng nào. App và bước xếp hạng chạy được cả khi chưa áp. Lùi: db/migrations/lui/lui-189.sql.
-- Cloud dùng tệp riêng docs/ops/cloud-schema-catchup-2026-12-27-ma-nhom-cung-can.sql, chỉ khi có lời riêng của Mạnh.

ALTER TABLE offer_price_rank ADD COLUMN IF NOT EXISTS same_home_group text;

COMMENT ON COLUMN offer_price_rank.same_home_group IS
  'GT19: mã nhóm tin bán S03 đang rao cùng một căn (mã tin nhỏ nhất của nhóm), NULL khi đứng một mình; không phải Gắn căn. Ghi bởi pipeline/xep-hang-gia.mjs';
