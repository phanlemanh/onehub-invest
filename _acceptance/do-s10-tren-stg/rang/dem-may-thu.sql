-- FR1 — đếm bảng phủ ca trên DB có dữ liệu máy thu. CHỈ ĐỌC. Chạy khi giữ khoá s4 (máy thu) hoặc trên DB lượt của M5.
-- Nguồn lấy theo sổ, không ghi tên nguồn. Đầu ra chỉ có số và thời điểm.
SET default_transaction_read_only = on;
WITH bt AS (
  SELECT s.snapshot_id, s.collected_at,
         EXISTS (SELECT 1 FROM stg_s10_stock k WHERE k.snapshot_id = s.snapshot_id)   AS co_can,
         EXISTS (SELECT 1 FROM stg_s10_project p WHERE p.snapshot_id = s.snapshot_id) AS co_ten
  FROM airbnb_snapshots s
  WHERE s.source = ANY (SELECT unnest(source_ids) FROM source_registry WHERE code = 'S10')
)
SELECT count(*) AS ban_thu,
       count(*) FILTER (WHERE co_can) AS co_can,
       count(*) FILTER (WHERE NOT co_can AND co_ten) AS chi_co_ten,
       count(*) FILTER (WHERE NOT co_can AND NOT co_ten) AS khong_gi,
       max(collected_at) AS moi_nhat_ban_cu,
       max(collected_at) FILTER (WHERE co_can) AS moi_nhat_ban_moi
FROM bt;
