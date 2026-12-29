-- 179_so_nguon_s08_s07.sql — HT11 so-nguon-s11-s08-dung-trang-thai: sổ nguồn khai bảng nạp của S08, ghi S07 tạm dừng.
-- Nguồn: hàng HT11 (đợt nen-ba-tang-1512) · thiết kế docs/superpowers/specs/2026-12-21-so-nguon-s11-s08-dung-trang-thai-design.md ·
-- hồ sơ _acceptance/so-nguon-s11-s08-dung-trang-thai (Mạnh duyệt Cổng Phạm vi và kế hoạch 21/12).
-- source_registry chỉ ở máy thu (tầng A), không lên cloud — không DDL cloud. Chỉ sửa DỮ LIỆU hai dòng, không đổi cột.
-- RESO: sổ vận hành nội bộ, không phải field tin/căn — không vào pipeline/mappings.yaml (ADR-0011).
--
-- Hai khối:
--   S08  khai hai bảng nạp khi ô còn rỗng; bỏ lý do «Chưa thu» và thay ghi chú, mỗi ô chỉ khi nguồn đang thu và ô còn chữ cũ.
--   S07  đang thu → tạm dừng, theo lời Mạnh 04/12 và 11/12. Giữ nguyên khi đã có dấu được cho thu lại: lệnh bật lại đã áp, hoặc bản
--        thu từ 05/12 giờ VN (nhận theo source_ids hoặc theo dòng ở bảng nạp). Nhịp 48 giờ, bảng nạp và dữ liệu đã thu không đụng.
--
-- Chạy lại không đổi ô nào. Lược đồ không có source_registry: không làm gì. Lùi: db/migrations/lui/lui-179.sql.
-- Tệp chỉ mang mã nguồn và tên bảng; không tên nguồn thật, không giá trị source_ids (AGENTS luật 6).

-- <<<S08
DO $$
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  UPDATE source_registry
     SET stg_tables = ARRAY['stg_s08_inventory', 'stg_s08_project']
   WHERE code = 'S08'
     AND cardinality(stg_tables) = 0;
  UPDATE source_registry
     SET reason = NULL
   WHERE code = 'S08'
     AND status = 'active'
     AND reason LIKE 'Chưa thu — đổi active khi%';
  UPDATE source_registry
     SET note = 'Thu mỗi tuần một lượt, chỉ đọc (AGENTS.md luật 5)'
   WHERE code = 'S08'
     AND status = 'active'
     AND note LIKE 'Chưa thu — đổi active khi%';
END $$;
-- S08>>>

-- <<<S07
DO $$
DECLARE
  so   record;
  bang text;
  moc  constant timestamptz := '2026-12-05T00:00:00+07:00';
  moi  boolean := false;
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  SELECT source_ids, stg_tables INTO so FROM source_registry WHERE code = 'S07' AND status = 'active';
  IF NOT FOUND THEN RETURN; END IF;
  -- Dấu «đã được cho thu lại» thứ nhất: lệnh bật lại đã áp.
  IF to_regclass('change_request_applies') IS NOT NULL THEN
    SELECT EXISTS (SELECT 1 FROM change_request_applies WHERE type = 'source.resume' AND target = 'S07' AND outcome = 'applied') INTO moi;
    IF moi THEN RETURN; END IF;
  END IF;
  -- Dấu thứ hai: bản thu từ mốc, nhận theo source_ids hoặc theo dòng ở bảng nạp.
  IF to_regclass('airbnb_snapshots') IS NOT NULL THEN
    SELECT EXISTS (SELECT 1 FROM airbnb_snapshots s WHERE s.collected_at >= moc AND s.source = ANY (so.source_ids)) INTO moi;
    IF moi THEN RETURN; END IF;
    FOREACH bang IN ARRAY coalesce(so.stg_tables, ARRAY[]::text[]) LOOP
      CONTINUE WHEN to_regclass(quote_ident(bang)) IS NULL;
      EXECUTE 'SELECT EXISTS (SELECT 1 FROM airbnb_snapshots s WHERE s.collected_at >= $1 AND EXISTS (SELECT 1 FROM '
              || quote_ident(bang) || ' t WHERE t.snapshot_id = s.snapshot_id))' INTO moi USING moc;
      IF moi THEN RETURN; END IF;
    END LOOP;
  END IF;
  UPDATE source_registry
     SET status = 'paused', reason = 'ngừng thu theo lời Mạnh 04/12/2026, nhắc lại 11/12/2026',
         resume_when = 'chỉ khi Mạnh có lời riêng cho thu lại S07'
   WHERE code = 'S07' AND status = 'active';
END $$;
-- S07>>>
