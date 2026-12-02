-- 140_source_registry_slo_hours.sql — HT48 (gom HT49) slo-s02-tam-ngay-canh-bao-dem-dau: tách nhịp khỏi SLO trong sổ nguồn.
-- Nguồn: hàng HT48, HT49 (GS cấp 29/11) · thiết kế docs/superpowers/specs/2026-11-29-slo-s02-tam-ngay-canh-bao-dem-dau-design.md ·
-- hồ sơ _acceptance/slo-s02-tam-ngay-canh-bao-dem-dau (Mạnh duyệt Cổng Phạm vi 29/11: Hỏi-2 ân hạn 12 giờ, Hỏi-3 cột mới).
-- source_registry chỉ ở máy thu (tầng A), không lên cloud — không DDL cloud.
-- RESO: cột sổ vận hành nội bộ (ngưỡng đo độ tươi), không phải field tin/căn — không vào pipeline/mappings.yaml (ADR-0011).
--
-- Hai ngưỡng: `cadence_hours` = nhịp, đo trên lần thu MỚI NHẤT (đỏ khi quá nhịp + 12 giờ ân hạn); `slo_hours` = SLO, đo trên
-- thị trường CŨ NHẤT của vòng quay. `slo_hours` NULL → SLO bằng nhịp, đo như trước 140 (mọi mã trừ S02).
-- S02: vòng quay 43 thị trường, 6 mỗi đêm → đủ vòng sau 8 đêm, nên SLO 192 giờ; nhịp 24 giờ (lượt mỗi tối).
-- Test đọc bảng VALUES dưới qua scripts/lib/so-nguon-122.mjs (nhip140), không chép số tay.
--
-- Chạy lại không đổi ô nào: cột IF NOT EXISTS, UPDATE chỉ khi slo_hours còn NULL — ô người vận hành đổi sau áp giữ nguyên.

-- <<<COT-140
ALTER TABLE source_registry ADD COLUMN IF NOT EXISTS slo_hours integer
  CONSTRAINT source_registry_slo_hours_check CHECK (slo_hours > 0);
-- COT-140>>>

COMMENT ON COLUMN source_registry.slo_hours IS
  'SLO độ tươi (giờ) đo trên thị trường cũ nhất của nguồn. NULL = SLO bằng cadence_hours (một ngưỡng). Một chỗ ghi: migration 140; HT48.';
COMMENT ON COLUMN source_registry.cadence_hours IS
  'Nhịp đo độ tươi (giờ) trên lần thu mới nhất — SLO của check-freshness và /ops khi slo_hours NULL; khi slo_hours có giá trị thì đỏ lúc quá nhịp + 12 giờ ân hạn. NULL = không đo («chưa khai SLO»). Migration 122, 140; NK1, HT48.';

-- <<<NHIP-140
UPDATE source_registry r
   SET cadence_hours = v.cadence_hours,
       slo_hours = v.slo_hours
  FROM (VALUES
    ('S02', 24, 192)
  ) AS v(code, cadence_hours, slo_hours)
 WHERE r.code = v.code
   AND r.slo_hours IS NULL;
-- NHIP-140>>>
