-- lui-179.sql — lùi 179_so_nguon_s08_s07.sql (HT11 so-nguon-s11-s08-dung-trang-thai). Chỉ chạy trên DB máy thu hay DB thử.
-- S08: mỗi ô lùi riêng, chỉ khi còn đúng giá trị 179 đã ghi — ô người vận hành sửa sau khi áp thì giữ. Chữ cũ chép nguyên văn từ
-- _acceptance/so-nguon-s11-s08-dung-trang-thai/probes/s08-truoc.json (ca HT11-AC-6 so md5).
-- S07: ba ô lùi cùng nhau, chỉ khi cả ba còn đúng giá trị 179 đã ghi. Lược đồ không có source_registry: không làm gì.

-- <<<LUI-S08
DO $$
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  UPDATE source_registry
     SET stg_tables = ARRAY[]::text[]
   WHERE code = 'S08'
     AND stg_tables = ARRAY['stg_s08_inventory', 'stg_s08_project'];
  UPDATE source_registry
     SET reason = 'Chưa thu — đổi active khi importer S08 vào stg_s08_inventory và SLO_HOURS có S08. Chỉ đọc, ≤1 lần/tuần, chỉ nội bộ (AGENTS.md luật 5); source_ids theo đề xuất bước 0 — sửa nếu collector đặt khác'
   WHERE code = 'S08'
     AND status = 'active'
     AND reason IS NULL;
  UPDATE source_registry
     SET note = 'Chưa thu — đổi active khi importer S08 vào stg_s08_inventory và SLO_HOURS có S08. Chỉ đọc, ≤1 lần/tuần, chỉ nội bộ (AGENTS.md luật 5); source_ids theo đề xuất bước 0 — sửa nếu collector đặt khác'
   WHERE code = 'S08'
     AND note = 'Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)';
END $$;
-- LUI-S08>>>

-- <<<LUI-S07
DO $$
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  UPDATE source_registry
     SET status = 'active', reason = NULL, resume_when = NULL
   WHERE code = 'S07'
     AND status = 'paused'
     AND reason = 'ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026'
     AND resume_when = 'chỉ khi Mạnh có lời riêng cho thu lại S07';
END $$;
-- LUI-S07>>>
