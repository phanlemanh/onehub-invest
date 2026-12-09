-- 149_source_registry_khop_ban_thu.sql — NK5 thuoc-s09-s07-nguon-kho: sổ nguồn khớp bản thu bộ thu đang ghi.
-- Nguồn: hàng NK5 (GS giao P4 01/12, đợt dot0-cam-mau) · thiết kế docs/superpowers/specs/2026-12-01-thuoc-s09-s07-nguon-kho-design.md ·
-- hồ sơ _acceptance/thuoc-s09-s07-nguon-kho (Mạnh duyệt Cổng Phạm vi và kế hoạch 01/12). Số 149 do GS cấp.
-- source_registry chỉ ở máy thu (tầng A), không lên cloud — không DDL cloud. Chỉ sửa DỮ LIỆU sổ, không đổi cột.
-- RESO: sổ vận hành nội bộ, không phải field tin/căn — không vào pipeline/mappings.yaml (ADR-0011).
--
-- Ba khối, theo thứ tự:
--   S09-BANG   S09 khai thêm bảng nạp danh bạ (bộ thu nay ghi bảng này; đo trên bảng cũ báo quá hạn giả).
--   SOURCE-IDS source_ids của S07, S09, S16 cộng mọi nguồn trên bản thu có dòng ở bảng nạp của CHÍNH mã — suy từ dữ liệu, tệp này
--              không mang giá trị nguồn nào (tầng A, AGENTS luật 6). Nguồn mà mã khác cũng có (ở bảng nạp hay ở source_ids, bất kỳ mã
--              nào của sổ): không cộng vào mã nào, báo một NOTICE chỉ nêu mã và số đếm.
--   S07        S07 từ nháp sang đang thu, nhịp 48 giờ — chỉ khi còn nháp; trạng thái khác (tạm dừng có lý do, đã đang thu) giữ nguyên.
--
-- Chạy lại không đổi ô nào: mỗi khối chỉ ghi khi còn thiếu. Lược đồ không có source_registry: không làm gì.
-- Chuỗi nháy đơn chỉ mang mã, tên bảng và trạng thái (ca NK5-AC-4); câu động và thông điệp dùng nháy đô-la.

-- <<<S09-BANG
DO $$
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  UPDATE source_registry
     SET stg_tables = stg_tables || 'stg_s09_danh_ba'::text
   WHERE code = 'S09'
     AND NOT ('stg_s09_danh_ba' = ANY (stg_tables));
END $$;
-- S09-BANG>>>

-- <<<SOURCE-IDS
DO $$
DECLARE
  r     record;
  bang  text;
  chung record;
BEGIN
  IF to_regclass('source_registry') IS NULL OR to_regclass('airbnb_snapshots') IS NULL THEN RETURN; END IF;
  -- Bảng tạm của khối; áp hai lần trong cùng giao dịch thì dựng lại từ đầu.
  DROP TABLE IF EXISTS pg_temp.nk5_nguon;
  CREATE TEMP TABLE nk5_nguon (code text NOT NULL, source text NOT NULL);
  FOR r IN SELECT code, stg_tables FROM source_registry ORDER BY code LOOP
    FOREACH bang IN ARRAY coalesce(r.stg_tables, ARRAY[]::text[]) LOOP
      -- Bảng khai mà DB không có (CI dựng từ migration, bảng chưa tạo) → bỏ qua.
      CONTINUE WHEN to_regclass(quote_ident(bang)) IS NULL;
      EXECUTE
        $q$INSERT INTO nk5_nguon (code, source)
           SELECT DISTINCT $1, s.source FROM airbnb_snapshots s
            WHERE s.source IS NOT NULL AND EXISTS (SELECT 1 FROM $q$ || quote_ident(bang) || $q$ t WHERE t.snapshot_id = s.snapshot_id)$q$
      USING r.code;
    END LOOP;
  END LOOP;
  -- Mã khác cũng có nguồn này (bảng nạp hay source_ids, mọi mã của sổ): sổ không nhận một nguồn cho hai mã.
  DROP TABLE IF EXISTS pg_temp.nk5_giu;
  CREATE TEMP TABLE nk5_giu AS
    SELECT code, source FROM nk5_nguon
    UNION SELECT sr.code, u.source FROM source_registry sr, unnest(sr.source_ids) AS u(source)
           WHERE u.source IN (SELECT n.source FROM nk5_nguon n WHERE n.code IN ('S07', 'S09', 'S16'));
  DELETE FROM nk5_nguon WHERE code NOT IN ('S07', 'S09', 'S16');
  FOR chung IN
    SELECT ma, count(*) AS so FROM (
      SELECT source, string_agg(DISTINCT code, $s$, $s$ ORDER BY code) AS ma
        FROM nk5_giu WHERE source IN (SELECT n.source FROM nk5_nguon n) GROUP BY source HAVING count(DISTINCT code) > 1
    ) x GROUP BY ma ORDER BY ma
  LOOP
    RAISE NOTICE USING MESSAGE = $m$NK5: nguồn dùng chung ở $m$ || chung.ma || $m$ — bỏ qua $m$ || chung.so;
  END LOOP;
  DELETE FROM nk5_nguon n
   WHERE n.source IN (SELECT source FROM nk5_giu GROUP BY source HAVING count(DISTINCT code) > 1);
  UPDATE source_registry sr
     SET source_ids = coalesce(sr.source_ids, ARRAY[]::text[]) || m.moi
    FROM (
      SELECT n.code, array_agg(DISTINCT n.source ORDER BY n.source) AS moi
        FROM nk5_nguon n JOIN source_registry x ON x.code = n.code
       WHERE NOT (n.source = ANY (coalesce(x.source_ids, ARRAY[]::text[])))
       GROUP BY n.code
    ) m
   WHERE sr.code = m.code;
  DROP TABLE pg_temp.nk5_nguon;
  DROP TABLE pg_temp.nk5_giu;
END $$;
-- SOURCE-IDS>>>

-- <<<S07
DO $$
BEGIN
  IF to_regclass('source_registry') IS NULL THEN RETURN; END IF;
  UPDATE source_registry
     SET status = 'active', cadence_hours = coalesce(cadence_hours, 48)
   WHERE code = 'S07'
     AND status = 'draft';
END $$;
-- S07>>>
