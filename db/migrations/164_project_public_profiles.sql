-- 164_project_public_profiles.sql — DA13 trang-du-an-invest: hồ sơ dự án công khai cho trang dự án trên Invest.
-- docs/superpowers/specs/2026-12-05-trang-du-an-invest-design.md §2–§4 · _acceptance/trang-du-an-invest/ (Cổng Phạm vi Mạnh duyệt
-- 05/12: biến thể Rộng, tiêu chí tính trong view, giá S16 không vào). Số 164 do giám sát cấp.
-- RESO DD 2.1: DevelopmentStatus (Property, Lookup Complete…) · SalesStatus là extension (khai ở pipeline/mappings.yaml
-- `project_status_map`, ROADMAP §3 mục 39) · investor ≈ BuilderName · tên dự án ≈ SubdivisionName (nút `project`, ADR-0013 §2).
--   project_public_profiles — MỘT dòng mỗi nút `project` đạt đủ ba vế tiêu chí (mục 39 siết mục 44, thiết kế §4):
--     (a) nối qua nguồn danh mục: dòng `noi` của project_links mang thẻ luật chưa đảo (mọi nguồn, kể cả S06 — biến thể Rộng)
--         hoặc can_cu = 'noi-tay', hoặc dòng `noi` của s08_project_links; nút ứng viên (`ung-vien`) không tính;
--     (b) area_ids có một khu `submarket`;
--     (c) có tin sống gắn dự án (offer_registry_link.project_node_id, kind bán/thuê, không S02/S08) hoặc có quỹ căn CĐT.
--     Thuộc tính (chủ đầu tư, pháp lý, quy mô, tiến độ) đọc qua CTE `thuoc_tinh` từ bản stg_s08_project mới nhất; DA15 thay CTE này.
--     Quỹ căn + giá CĐT lấy trọn từ MỘT nguồn: bản chụp S08 hay S09 mới hơn (cùng ngày giờ VN thì S08), không cộng hai quỹ.
--     Ánh xạ chữ nguồn → DevelopmentStatus / SalesStatus chép nguyên từ mappings.yaml (`anh_xa_tien_do`, `anh_xa_ban`); test so hai bên.
-- Chỉ giá trị đã gom, không dòng thô. Không cột hay giá trị mang tên nguồn thật; mã nguồn S0x chỉ trong eligibility_basis.
-- Không sync nguyên view: sync-cloud chép thành BẢNG cùng tên trên cloud (DDL docs/ops/cloud-schema-catchup-*-trang-du-an.sql,
-- áp theo _acceptance/trang-du-an-invest/ap.md, cần lời Mạnh). Ô chữ đi qua bộ che tên nguồn như mọi bảng FILL.
-- Áp lại được (CREATE OR REPLACE VIEW). Lùi: DROP VIEW IF EXISTS project_public_profiles;

CREATE OR REPLACE VIEW project_public_profiles AS
WITH
anh_xa_tien_do (raw, code) AS (VALUES
  ('Đã bàn giao', 'Complete'),
  ('Nhận sổ hồng ngay', 'Complete')
),
anh_xa_ban (nguon, raw, code) AS (VALUES
  ('S08', 'notSold', 'OnSale'),
  ('S09', 'AVAILABLE', 'OnSale')
),
p AS (
  SELECT id, slug, name, area_ids FROM asset_nodes WHERE node_type = 'project'
),
lk AS (
  SELECT l.asset_node_id AS id, l.source, l.source_project_id AS ma,
         (l.rule_id IS NOT NULL AND r.dao_at IS NULL) AS qua_the, l.can_cu
    FROM project_links l
    LEFT JOIN project_link_rules r ON r.id = l.rule_id
   WHERE l.status = 'noi' AND l.asset_node_id IS NOT NULL
  UNION ALL
  SELECT asset_node_id, 'S08', project_id, false, 's08-links'
    FROM s08_project_links
   WHERE status = 'noi' AND asset_node_id IS NOT NULL
),
noi AS (  -- vế (a): mỗi nút một mảng căn cứ, thứ tự tất định
  SELECT id, array_agg(DISTINCT co ORDER BY co) AS basis
    FROM (
      SELECT id, CASE WHEN can_cu = 's08-links' THEN 's08-links'
                      WHEN can_cu = 'noi-tay' THEN 'noi-tay'
                      ELSE source || '-the-luat' END AS co
        FROM lk
       WHERE can_cu = 's08-links' OR can_cu = 'noi-tay' OR (qua_the AND coalesce(can_cu, '') <> 'ung-vien')
    ) x
   GROUP BY id
),
xa AS (  -- vế (b): phường/xã nhỏ nhất theo id (tất định) và thị trường cha
  SELECT DISTINCT ON (p.id) p.id, ar.id AS ward_area_id, ar.parent_id AS market_area_id
    FROM p
    JOIN LATERAL unnest(p.area_ids) a(area_id) ON true
    JOIN areas ar ON ar.id = a.area_id AND ar.region_type = 'submarket'
   ORDER BY p.id, ar.id
),
tin AS (  -- vế (c), phần tin
  SELECT DISTINCT r.project_node_id AS id
    FROM offer_registry_link r
    JOIN sale_offers s ON s.offer_id = r.offer_id
   WHERE r.project_node_id IS NOT NULL
     AND s.kind IN ('sale', 'rent_lt')
     AND s.source <> ALL (ARRAY['S02', 'S08'])
),
thuoc_tinh AS (  -- bản stg_s08_project mới nhất mỗi nút (DA15 thay CTE này bằng kho thuộc tính)
  SELECT DISTINCT ON (lk.id) lk.id,
         NULLIF(NULLIF(btrim(sp.investor), ''), 'KHÁC') AS investor,
         NULLIF(NULLIF(btrim(sp.ownership_type_raw), ''), 'KHÁC') AS legal_status,
         NULLIF(NULLIF(btrim(sp.total_area_raw), ''), 'KHÁC') AS project_scale,
         NULLIF(btrim(sp.progress_raw), '') AS progress_raw
    FROM lk
    JOIN stg_s08_project sp ON sp.project_id = lk.ma
   WHERE lk.source = 'S08'
   ORDER BY lk.id, sp.fetched_at DESC NULLS LAST, sp.snapshot_id DESC
),
s08_ma AS (SELECT DISTINCT id, ma FROM lk WHERE source = 'S08'),
s08_ban AS (  -- bản chụp quỹ S08 mới nhất mỗi nút
  SELECT DISTINCT ON (m.id) m.id, i.snapshot_id
    FROM s08_ma m
    JOIN stg_s08_inventory i ON i.project_id = m.ma
   ORDER BY m.id, coalesce(i.fetched_at, i.captured_at) DESC, i.snapshot_id DESC
),
quy_s08 AS (
  SELECT b.id, 'S08'::text AS nguon,
         max(coalesce(i.fetched_at, i.captured_at)) AS luc,
         min(i.apartment_price) FILTER (WHERE i.apartment_price > 0) AS gia_min,
         max(i.apartment_price) FILTER (WHERE i.apartment_price > 0) AS gia_max,
         count(*) AS tong,
         count(*) FILTER (WHERE ax.code = 'OnSale') AS con
    FROM s08_ban b
    JOIN s08_ma m ON m.id = b.id
    JOIN stg_s08_inventory i ON i.project_id = m.ma AND i.snapshot_id = b.snapshot_id
    LEFT JOIN anh_xa_ban ax ON ax.nguon = 'S08' AND ax.raw = i.state
   GROUP BY b.id
),
quy_s09 AS (  -- v_s09_db_quy_can đã là bản đủ mới nhất mỗi dự án nguồn
  SELECT lk.id, 'S09'::text AS nguon,
         max(d.fetched_at) AS luc,
         min(q.gia_ban_min) AS gia_min,
         max(coalesce(q.gia_ban_max, q.gia_ban_min)) AS gia_max,
         count(*) AS tong,
         count(*) FILTER (WHERE ax.code = 'OnSale') AS con
    FROM (SELECT DISTINCT id, ma FROM lk WHERE source = 'S09') lk
    JOIN v_s09_db_quy_can q ON q.du_an_id::text = lk.ma
    LEFT JOIN v_s09_db_quy_can_doi_soat d ON d.snapshot_id = q.snapshot_id AND d.du_an_id = q.du_an_id
    LEFT JOIN anh_xa_ban ax ON ax.nguon = 'S09' AND ax.raw = q.trang_thai_ban
   GROUP BY lk.id
),
quy AS (  -- một nguồn mỗi nút: bản chụp mới hơn theo ngày giờ VN; cùng ngày thì S08
  SELECT DISTINCT ON (id) id, nguon, gia_min, gia_max, tong, con,
         (luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS as_of
    FROM (SELECT * FROM quy_s08 UNION ALL SELECT * FROM quy_s09) u
   ORDER BY id, (luc AT TIME ZONE 'Asia/Ho_Chi_Minh')::date DESC NULLS LAST, (nguon = 'S08') DESC
),
cay AS (  -- nút dự án + con cháu
  WITH RECURSIVE c AS (
    SELECT id AS goc, id FROM p
    UNION ALL
    SELECT c.goc, n.id FROM asset_nodes n JOIN c ON n.parent_id = c.id
  ) SELECT goc, id FROM c
),
phan_khu AS (
  SELECT c.goc AS id, count(*) AS n
    FROM cay c JOIN asset_nodes n ON n.id = c.id AND n.node_type = 'subzone'
   GROUP BY c.goc
),
toa AS (
  SELECT c.goc AS id, count(DISTINCT b.building_key) AS n
    FROM cay c
    JOIN v_toa_nut_vung v ON v.region_node_id = c.id
    JOIN buildings b ON b.building_key = v.building_key AND b.status = 'active'
   GROUP BY c.goc
)
SELECT p.id AS project_node_id,
       p.slug,
       p.name,
       xa.market_area_id,
       xa.ward_area_id,
       coalesce(pk.n, 0)::int AS subzone_count,
       tt.investor,
       tt.legal_status,
       tt.project_scale,
       td.code AS development_status,
       CASE WHEN q.con > 0 THEN 'OnSale' END AS sales_status,
       CASE WHEN q.con > 0 THEN 'dang_mo_ban'
            WHEN td.code = 'Complete' THEN 'da_ban_giao' END AS status_badge,
       coalesce(t.n, 0)::int AS building_count,
       q.gia_min AS cdt_price_min_vnd,
       q.gia_max AS cdt_price_max_vnd,
       CASE WHEN q.gia_min IS NOT NULL THEN q.as_of END AS cdt_price_as_of,
       q.tong::int AS inventory_total,
       q.con::int AS inventory_available,
       q.as_of AS inventory_as_of,
       noi.basis AS eligibility_basis
  FROM p
  JOIN noi ON noi.id = p.id
  JOIN xa ON xa.id = p.id
  LEFT JOIN quy q ON q.id = p.id
  LEFT JOIN thuoc_tinh tt ON tt.id = p.id
  LEFT JOIN anh_xa_tien_do td ON td.raw = tt.progress_raw
  LEFT JOIN phan_khu pk ON pk.id = p.id
  LEFT JOIN toa t ON t.id = p.id
 WHERE EXISTS (SELECT 1 FROM tin WHERE tin.id = p.id) OR q.tong > 0
;

COMMENT ON VIEW project_public_profiles IS
  'DA13: một dòng mỗi dự án đạt tiêu chí mở trang Invest (nối danh mục qua thẻ luật/duyệt tay · có xã · có tin hoặc quỹ căn CĐT); giá trị đã gom, chỉ đọc, sync-cloud chép thành bảng trên cloud';
