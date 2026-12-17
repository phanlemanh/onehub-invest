-- 168_offer_area_band_nhanh.sql — GC3 dien-tich-suy-ra-len-cong: chỉ mục theo bài cho silver_labels, để view offer_area_band (158)
-- đọc nhanh. Vế NOT EXISTS của view tra nhãn theo post_id không kèm source_code; chỉ mục có sẵn (065) đứng đầu bằng source_code,
-- Postgres 17 không skip scan, nên mỗi tin ứng viên quét cả bảng nhãn (MSA đo trên M5 05/12: 109 s cho 2.457 dòng, sau chỉ mục 0,36 s). Chữ view giữ
-- nguyên: kết quả từng dòng không đổi, app tra theo từng offer_id vẫn đẩy được điều kiện vào view. Phát hiện ở S4 vòng 2, GS giao
-- sửa trong vòng; số 168 do LL cấp. Chỉ máy thu (silver_labels không lên cloud). Lùi: _acceptance/dien-tich-suy-ra-len-cong/lui/
-- lui-168.sql. Idempotent.
CREATE INDEX IF NOT EXISTS silver_labels_post_intent_idx ON silver_labels (post_id, listing_intent);
ANALYZE silver_labels;
