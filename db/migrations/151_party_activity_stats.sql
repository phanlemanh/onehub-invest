-- 151_party_activity_stats.sql — NG1 tong-hop-theo-nguoi: bảng tổng hợp tính sẵn theo Người cuối (một dòng mỗi người không ở
-- trạng thái merged) và bảng theo tuần giờ VN. NG2 (hồ sơ 360) và NG3 (danh sách chế độ Môi giới) chỉ đọc hai bảng này (luật 10).
-- Căn cứ: docs/superpowers/specs/2026-12-01-tong-hop-theo-nguoi-design.md · _acceptance/tong-hop-theo-nguoi/contract.md (Mạnh duyệt
-- 01/12) · ROADMAP §3 mục 66. Số 151 do GS cấp 01/12.
-- Ghi: pipeline/lib/tong-hop-nguoi.mjs `buocTongHopNguoi` — một giao dịch, khoá tư vấn hashtext('tong-hop-nguoi'), DELETE trọn rồi
-- INSERT … SELECT từ pipeline/sql/430_party_activity_stats.sql. Không khoá ngoại tới parties: bảng tính lại trọn mỗi lượt.
-- Chỉ local: KHÔNG sync cloud ở hàng này (lên cloud là NG5). Không SĐT, không tên: chỉ khoá người pty_…, mã nguồn S0x, số đếm,
-- mã phường, id nút dự án, giá.
-- NULL = «chưa biết» (không khu, không dự án, không giá); 0 = «không có».
-- contact_level là trục riêng của bảng (xac_minh · suy_ra · khong), không phải field RESO: CHECK tại cột.
-- Idempotent: CREATE … IF NOT EXISTS; chạy lại không lỗi, lược đồ không đổi.
-- Lùi: DROP TABLE IF EXISTS party_activity_weeks, party_activity_stats;

CREATE TABLE IF NOT EXISTS party_activity_stats (
  party_key            text        PRIMARY KEY CHECK (party_key ~ '^pty_[0-9A-HJKMNP-TV-Z]{26}$'),
  source               text        NOT NULL CHECK (source ~ '^S0[1-9]$'),
  -- tin sống (retired_at IS NULL) offer_status = 'active' · sống trạng thái khác · bản ghi nghỉ
  n_offers_active      integer     NOT NULL CHECK (n_offers_active >= 0),
  n_offers_unknown     integer     NOT NULL CHECK (n_offers_unknown >= 0),
  n_offers_retired     integer     NOT NULL CHECK (n_offers_retired >= 0),
  -- tin sống theo kind
  n_sale_active        integer     NOT NULL CHECK (n_sale_active >= 0),
  n_rent_active        integer     NOT NULL CHECK (n_rent_active >= 0),
  -- tin có first_seen (ngày VN) trong (as_of − 30, as_of]
  n_offers_new_30d     integer     NOT NULL CHECK (n_offers_new_30d >= 0),
  first_seen           timestamptz,
  last_seen            timestamptz,
  -- phường nhiều tin sống nhất; hoà → last_seen mới nhất → area_id nhỏ nhất
  main_area_id         text,
  main_area_offers     integer     CHECK (main_area_offers > 0),
  n_areas              integer     CHECK (n_areas > 0),
  -- dự án gốc (offer_project.status = 'mot_du_an') nhiều tin sống nhất; cùng luật hoà
  main_project_node_id bigint,
  main_project_offers  integer     CHECK (main_project_offers > 0),
  n_projects           integer     CHECK (n_projects > 0),
  -- percentile_cont trên price_vnd của tin sống có giá, tách bán / thuê (Hỏi-2: p25–p75 kèm trung vị)
  sale_price_p25       numeric,
  sale_price_p50       numeric,
  sale_price_p75       numeric,
  rent_price_p25       numeric,
  rent_price_p50       numeric,
  rent_price_p75       numeric,
  -- số tuần VN có tin mới trong tuần chứa as_of và 12 tuần trước
  active_weeks_13      integer     NOT NULL CHECK (active_weeks_13 BETWEEN 0 AND 13),
  contact_level        text        NOT NULL CHECK (contact_level IN ('xac_minh', 'suy_ra', 'khong')),
  -- phát biểu suy luận luật tiem-nang-v1 (Hỏi-1); potential_evidence mang luat, evidence_tier, method và các thành phần
  potential_score      numeric(4,3) NOT NULL CHECK (potential_score BETWEEN 0 AND 1),
  potential_evidence   jsonb       NOT NULL,
  as_of                date        NOT NULL,
  run_id               text        NOT NULL,
  CONSTRAINT party_activity_stats_khu_chk CHECK ((main_area_id IS NULL) = (n_areas IS NULL)
                                                 AND (main_area_id IS NULL) = (main_area_offers IS NULL)),
  CONSTRAINT party_activity_stats_du_an_chk CHECK ((main_project_node_id IS NULL) = (n_projects IS NULL)
                                                   AND (main_project_node_id IS NULL) = (main_project_offers IS NULL))
);
CREATE INDEX IF NOT EXISTS party_activity_stats_source_idx ON party_activity_stats (source);
CREATE INDEX IF NOT EXISTS party_activity_stats_area_idx ON party_activity_stats (main_area_id) WHERE main_area_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS party_activity_stats_project_idx ON party_activity_stats (main_project_node_id)
  WHERE main_project_node_id IS NOT NULL;

-- Thưa: chỉ (người cuối, tuần VN) có tin mới theo first_seen; tuần = date_trunc('week', first_seen AT TIME ZONE 'Asia/Ho_Chi_Minh').
CREATE TABLE IF NOT EXISTS party_activity_weeks (
  party_key    text    NOT NULL CHECK (party_key ~ '^pty_[0-9A-HJKMNP-TV-Z]{26}$'),
  week_start   date    NOT NULL CHECK (extract(isodow FROM week_start) = 1),
  n_new_offers integer NOT NULL CHECK (n_new_offers > 0),
  n_new_sale   integer NOT NULL CHECK (n_new_sale >= 0),
  n_new_rent   integer NOT NULL CHECK (n_new_rent >= 0),
  as_of        date    NOT NULL,
  run_id       text    NOT NULL,
  PRIMARY KEY (party_key, week_start)
);
