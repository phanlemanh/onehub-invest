-- 144_danh_ba_moc.sql — DA43 nap-s09-can-cao-tang-vao-danh-ba: mốc của bước dựng danh bạ chạy đêm (số 144 Phiên giám sát cấp 30/11).
-- Kế hoạch docs/superpowers/plans/2026-11-26-nap-s09-can-cao-tang-vao-danh-ba.md Task 4, AC-8: bước đêm chỉ đọc lại view căn cao tầng
-- S09 (v_s09_db_can_cao_tang, 130) khi có bản thu mới hoặc bí danh toà S09 mới hơn mốc lượt trước. Một dòng mỗi bước (`buoc`).
-- Bảng nội bộ máy thu: KHÔNG nằm trong danh sách đẩy của pipeline/sync-cloud.mjs. Không chứa tên nguồn hay giá trị nguồn.
CREATE TABLE IF NOT EXISTS danh_ba_moc (
  buoc      text        PRIMARY KEY CHECK (btrim(buoc) <> ''),
  moc       timestamptz NOT NULL,                 -- mốc dữ liệu vào đã xử lý (không phải giờ chạy)
  cap_nhat  timestamptz NOT NULL DEFAULT now()    -- giờ lượt ghi mốc
);
COMMENT ON TABLE danh_ba_moc IS 'DA43: mốc dữ liệu vào đã xử lý của từng bước dựng danh bạ chạy đêm (bước căn S09: s09-can).';
