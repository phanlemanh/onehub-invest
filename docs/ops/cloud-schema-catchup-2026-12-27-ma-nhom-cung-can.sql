-- cloud-schema-catchup-2026-12-27-ma-nhom-cung-can.sql — GT19 gia-tot-khong-lap-can: cột mã nhóm tin cùng căn cho cloud (Supabase).
-- CHỈ chạy khi có lời riêng của Mạnh, theo _acceptance/gia-tot-khong-lap-can/ho-so-ap.md, sau khi máy thu đã áp 189 và chạy ổn một lượt.
-- Trước khi áp, sync-cloud bỏ qua cột này kèm một dòng «lệch schema», màn Ops bản cloud vẫn chạy và chưa gom. Giá trị chỉ là mã tin.
-- Áp lại được, không chạm dòng nào. Lùi: ALTER TABLE offer_price_rank DROP COLUMN IF EXISTS same_home_group;

ALTER TABLE offer_price_rank ADD COLUMN IF NOT EXISTS same_home_group text;
