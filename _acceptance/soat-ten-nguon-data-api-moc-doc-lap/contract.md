---
schema_version: 1
feature: Test soát tên nguồn của data-api so bảng, view của lược đồ mẫu với mốc viết sẵn trong test, không với danh sách rút từ chính schema.sql đang kiểm; thêm bảng hay view lạ vào schema.sql thì test đỏ (PB21)
slug: soat-ten-nguon-data-api-moc-doc-lap
owner: phanlemanh@gmail.com
risk_tier: T2
surfaces: [api]
status: signed-off
design_doc: docs/superpowers/specs/2026-11-29-soat-ten-nguon-data-api-moc-doc-lap-design.md
approved_by: Mạnh
approved_at: 2026-11-29
---

# Acceptance Contract: soat-ten-nguon-data-api-moc-doc-lap

## Context

Hàng PB21 (nạp bù 29/11 — Ngoài-10 của PB7, GS cấp 28/11 07:51Z). Nhóm ca `PB5-AC-4` của
`scripts/data-api-ten-nguon.test.mjs` dựng DB từ `data-api/db/schema.sql` + `seed.sql` rồi so bảng/view với danh sách rút
từ CHÍNH `schema.sql` (`mongTuTep`), nên cấy `CREATE TABLE IF NOT EXISTS <lạ>` hay `CREATE VIEW <lạ>` vào tệp thì hai vế
cùng có và ca vẫn xanh. Hôm nay tệp có 36 bảng + 2 view, cộng 3 đối tượng PostGIS = 41. Phương án: design §2 (mốc viết sẵn
`MOC_DOI_TUONG`, một hàm so `lechMoc`; lối ghim băm là câu Hỏi-1). Hàng nền: không ô nào trên màn đổi.

## Criteria

- AC-1: Given cây sau hàng và PostGIS dùng một lần (`scripts/data-api-ten-nguon-db.sh`), When chạy nhóm ca `PB5-AC-4`,
  Then ca cây thật so danh sách bảng/view của DB mẫu với hằng `MOC_DOI_TUONG` viết sẵn trong test (41 phần tử, tên đã che,
  không chuỗi tên nguồn thật) bằng hàm `lechMoc`, ra `{ thieu: [], thua: [] }`; số phần tử của mốc = 41 được khẳng định
  trong ca; danh sách so không rút từ `schema.sql` (hàm `mongTuTep` không còn trả danh sách đối tượng); 29 mặc định cột và
  ánh xạ `source_registry` giữ nguyên; không ca nào bị bỏ qua.
- AC-2: Given bản sao `data-api/` trong thư mục tạm của test, When cấy (a) `CREATE TABLE IF NOT EXISTS pb21_bang_la (id int)`,
  (b) `CREATE VIEW pb21_view_la AS SELECT 1 AS x` vào `schema.sql`, (c) bỏ khúc 018, Then cùng hàm `lechMoc` của ca cây thật
  cho đúng một lệch mỗi ca: (a) `thua` = [`BASE TABLE pb21_bang_la`], (b) `thua` = [`VIEW pb21_view_la`], (c) `thieu` =
  [`BASE TABLE ops_audit`]; thông điệp ghim khi ca cây thật đỏ «PB21 ngoài mốc: <đối tượng>» / «PB21 thiếu so mốc: <đối tượng>».
- AC-3: Given bản chép `scripts/`, `data-api/`, `db/migrations/`, `app/package.json` trong
  `.acceptance-runs/soat-ten-nguon-data-api-moc-doc-lap/` (không ghi cây nguồn), When chạy `scripts/data-api-ten-nguon-db.sh`
  của bản chép ở năm ô — (goc) test mới không cấy; (bang-la) test mới, cấy bảng lạ vào `schema.sql`; (view-la) test mới, cấy
  view lạ; (bo-018) test mới, bỏ khúc 018 khỏi `schema.sql`; (cu-bang-la) test của merge-base, cấy bảng lạ — Then goc thoát 0;
  bang-la thoát khác 0 với «PB21 ngoài mốc: BASE TABLE pb21_bang_la»; view-la thoát khác 0 với «PB21 ngoài mốc: VIEW
  pb21_view_la»; bo-018 thoát khác 0 với «PB21 thiếu so mốc: BASE TABLE ops_audit»; cu-bang-la thoát 0 (lỗ của bản cũ có
  thật); cuối lượt `git status --porcelain` của cây nguồn không đổi.
- AC-4: Given cây sau hàng, When soát, Then (a) mọi tệp đổi nằm trong `scripts/data-api-ten-nguon.test.mjs`,
  `_acceptance/soat-ten-nguon-data-api-moc-doc-lap/**`, khoá `executors.*.pb21*` của `_acceptance/config.yaml`,
  `PRODUCT-MAP.md`, `LO-TRINH.html`, design doc; (b) các ca PB5-AC-1..3 của tệp xanh không cần DB (`node --test
  scripts/data-api-ten-nguon.test.mjs`); (c) MỌI tệp đổi so nền (tệp test, probe, design, hồ sơ) không chứa chuỗi tên
  nguồn thật — bộ quét `findSourceNames` với tên đọc lúc chạy (`sourceRegistrySeeds`), không tên nào viết trong probe: 0;
  (d) job `scripts` của `.github/workflows/ci-test.yml` có service PostGIS ở cổng 5433 và chạy `node --test
  scripts/*.test.mjs`, tệp test vẫn rơi về URL ấy khi `CI` đặt, và `scripts/ci-bo-qua.json` không bỏ ca `PB5-AC-4` nào —
  nhóm ca chạy thật trên CI.

## Coverage

- Bỏ quét hình thái: không gian là ba kiểu cấy × hai bản test, liệt trọn ở bảng phủ ca design §3 (sổ: `bỏ coverage-scan`).
- Trục A — đối tượng cấy: bảng · view · bỏ bảng [AC-2, AC-3 — cả ba ô đầu-cuối]
- Trục B — bản test: mới · của merge-base [AC-3]
- Trục C — mốc độc lập: hằng viết sẵn, đủ 41, không rút từ tệp [AC-1]
- Trục D — không lan: PB5-AC-1..3, mặc định cột, ánh xạ nguồn, không tên nguồn thật ở mọi tệp đổi [AC-1, AC-4]
- Trục E — nơi chạy: máy dev (PostGIS dùng một lần) · CI (job `scripts`, service PostGIS) [AC-1, AC-4]

## Out of scope

- Bảng lạ tạo trong `seed.sql`: hôm nay đã đỏ (vế mong không đọc `seed.sql`), không đổi.
- Materialized view, foreign table, bảng ở schema khác `public`: vế DB chỉ liệt `BASE TABLE`/`VIEW` của `public` như hôm
  nay; `schema.sql` hôm nay không có kiểu nào trong ba kiểu ấy.
- Mặc định cột của bảng khúc PB2 (`bangPb2` vẫn rút từ tệp): ngoài kết quả của hàng.
- Đổi `scripts/data-api-ten-nguon-db.sh` hay khoá `pb5_db_mau` — dùng nguyên.
- Cập nhật `docs/ROADMAP.md` §2, §4 — GS làm lúc gộp.

## Notes

- Nhánh `fix/soat-ten-nguon-data-api-moc-doc-lap` do GS đẩy trên origin ＠48ec70352 (29/11).
- Hàng nào thêm bảng/view vào lược đồ mẫu (PB13: bốn bảng khách API) phải thêm dòng vào `MOC_DOI_TUONG` cùng PR.
- Known limits — chọn ở Cổng Bằng chứng 2026-11-30:
  - Ngoài-1: bộ soát các ca cũ PB5-AC-1..3 chỉ kiểm cả nhóm chạy xanh, chưa đếm từng ca, nên một ca bị bỏ qua vẫn có thể lọt.
  - Trong-1..3 (AC-4c): bộ soát tên nguồn thật bỏ qua các tệp bằng chứng và hồ sơ do máy viết (s4-args, run-log, báo cáo bằng chứng, review-findings, usage-report, trang bằng chứng, evidence/), rộng hơn mức hợp đồng hứa; lượt quét không loại trừ sau vòng 3 đếm 0 tên nguồn thật trên 15 tệp đã commit của hồ sơ.
