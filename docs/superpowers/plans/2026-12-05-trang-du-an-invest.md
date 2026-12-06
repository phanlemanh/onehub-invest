# DA13 Trang dự án trên Invest — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trang `/vn/<thị trường>/projects/<slug>` đọc một view hồ sơ dự án công khai (máy thu) / bảng cùng tên (cloud), chỉ dự án đạt
ba vế tiêu chí mở được trang.

**Architecture:** Migration mới tạo `VIEW project_public_profiles` (một dòng mỗi dự án đạt; thuộc tính từ S08 mới nhất qua CTE
`thuoc_tinh`; quỹ căn và giá CĐT từ đúng một nguồn S08 hay S09; huy hiệu theo ánh xạ khai ở `pipeline/mappings.yaml`). `sync-cloud`
chép view thành bảng cùng tên (khuôn VT1, migration 148). App thay bản bấm được (`proto-data.ts`) bằng loader `lib/projects-public.ts`.

**Tech Stack:** PostgreSQL 16 + PostGIS (SQL thuần), Node `.mjs` (pipeline, `node:test`), Next.js 16 server components + ReUI.

**Spec:** `docs/superpowers/specs/2026-12-05-trang-du-an-invest-design.md` · hợp đồng `_acceptance/trang-du-an-invest/contract.md`
(12 AC, đã duyệt 05/12) · `evals.yaml` (E1–E19) · `bang-phu-ca.md`.

## Global Constraints

- Số migration: **164** (giám sát cấp 05/12; `NNN` dưới đây = 164). Không sửa migration đã commit.
- Thứ tự theo giám sát (05/12): Task 3 (sửa `pipeline/sync-cloud.mjs`) chỉ bắt đầu SAU khi HT10 vào `main` và nhánh đã merge `main`
  (HT10, CG12, GC3 cùng chạm tệp này). `app/src/lib/offers-public.ts`, `offer-card.tsx`, `offer-body.tsx` (Task 6): thay đổi nhỏ,
  commit riêng (CG14, GC3 cùng sửa). `pipeline/mappings.yaml`, `CONTEXT.md`: chỉ thêm dòng của DA13, không sắp lại.
- Biến thể tiêu chí: **Rộng** (Hỏi-2) — tính cả thẻ luật S06. Đích 417 dự án (đo 04/12, ±5%).
- Không thêm `project_links`, `s08_project_links` hay bảng `stg_*` nào vào `FILL` (AC-10; thuộc DN4).
- Giá S16 không vào (Hỏi-5). Hai nguồn quỹ không cộng: nguồn có bản chụp mới hơn, cùng ngày thì S08 (AC-2).
- Không mã `S0x`, tên nguồn, tên miền, URL gốc, SĐT trong HTML (AC-7). Dòng nguồn ghi «theo danh mục chủ đầu tư, cập nhật {ngày}».
- DDL cloud chỉ áp khi có lời riêng của Mạnh; hàng này chỉ viết tệp catch-up + `ap.md`.
- Test chạm DB chạy qua `db/db-thu.sh oneinvest_suite_* --chay` (lệnh trong `_acceptance/config.yaml`: `da13_view`, `da13_sync`,
  `da13_ddl`, `da13_app`); trên Mac mini chỉ khi giữ s4, không thì soát M5. Viết mã: chỉ chạy test thuần nêu tên với
  `DATABASE_URL=postgres://x:x@127.0.0.1:1/x`.
- UI: luật ReUI + `.claude/skills/onehub-ui/`; component đã có ở `app/src/components/project/` giữ nguyên bố cục đã duyệt ở
  bước thiết kế (`design-pass.md`).

## Vùng (giám sát đã khai 05/12)

`db/migrations/NNN_*project_public_profiles*`, `pipeline/mappings.yaml`, `pipeline/sync-cloud.mjs`, `pipeline/sync-cloud-trang-du-an.test.mjs`,
`pipeline/tests/trang-du-an*.itest.mjs`, `docs/ops/cloud-schema-catchup-*-trang-du-an.sql`, `app/src/lib/projects-public.ts`,
`app/src/lib/offers-public.ts`, `app/src/components/project/**`, `app/src/components/listing/offer-card.tsx`,
`app/src/components/listing/offer-body.tsx`, `app/tests/trang-du-an-invest*`, `scripts/quet-ten-nguon-html.mjs`,
`scripts/quet-ten-nguon-html.test.mjs`, `CONTEXT.md`, `.claude/skills/onehub-ui/routes.md`.

## Review Focus

1. Dự án có hai dòng thuộc tính S08 cùng `fetched_at` → view phải ra đúng một dòng (chọn tất định theo `snapshot_id`). Test ở Task 2.
2. Một dự án nối qua nhiều nguồn ở vế (a) (S08 thẻ luật + S06 thẻ luật) → một dòng, `eligibility_basis` liệt kê đủ, không nhân dòng. Task 2.
3. Slug có chữ hoa, dấu, `%2F`, khoảng trắng → 404, không lỗi 500 và không truy vấn ra dự án khác. Task 5.
4. `?page=` vượt số trang, âm, chữ → kẹp về khoảng hợp lệ; `?kind=` lạ → `sale`. Task 5.
5. Tin gắn cả toà và dự án (hai dòng `offer_registry_link` cùng tin) → đếm một lần trên tab. Task 5 và probe Task 8.

---

### Task 1: Ánh xạ tiến độ và trạng thái bán (mappings.yaml)

**Files:**
- Modify: `pipeline/mappings.yaml` (thêm `enums.project_development_status`, `enums.project_sales_status`, cùng khuôn `enums.offer_status` dòng 685)
- Test: phần ánh xạ của `pipeline/tests/trang-du-an.itest.mjs` (Task 2 đọc tệp này)

**Interfaces:**
- Produces: hai enum, mỗi giá trị `{ code, label_vi, dd_lookup, nguon: [chữ nguồn…] }`.
  `project_development_status`: `Complete` ← {«Đã bàn giao», «Nhận sổ hồng ngay»}; các chữ S08 còn lại (bảy chữ, đếm
  `SELECT DISTINCT progress_raw FROM stg_s08_project`) khai `code: null` (không huy hiệu) — mỗi chữ có dòng.
  `project_sales_status`: `OnSale` ← S08 `notSold`, S09 `AVAILABLE`.
  Khai RESO đủ 6 điều kiện của ADR-0011 cho `SalesStatus` (extension mục 39).

- [ ] Viết khối YAML; chạy `node -e "require('js-yaml')"`-tương đương bằng bộ đọc mappings đang dùng ở pipeline để chắc tệp còn parse.
- [ ] Commit `feat(pipeline): DA13 ánh xạ tiến độ và trạng thái bán dự án (trang-du-an-invest)`.

### Task 2: View `project_public_profiles` + itest (E1–E3)

**Files:**
- Create: `db/migrations/NNN_project_public_profiles.sql`
- Create: `pipeline/tests/trang-du-an.itest.mjs`

**Interfaces:**
- Consumes: Task 1 (bảng ánh xạ chép thành CTE `VALUES` trong view; test so hai bên).
- Produces: `VIEW project_public_profiles` với đúng các cột của thiết kế §2:
  `project_node_id, slug, name, market_area_id, ward_area_id, subzone_count, investor, legal_status, project_scale,
  development_status, sales_status, status_badge, building_count, cdt_price_min_vnd, cdt_price_max_vnd, cdt_price_as_of,
  inventory_total, inventory_available, inventory_as_of, eligibility_basis` (`eligibility_basis text[]`, phần tử thuộc
  {`S08-the-luat`,`S09-the-luat`,`S06-the-luat`,`noi-tay`,`s08-links`}; `status_badge` ∈ {`dang_mo_ban`,`da_ban_giao`,NULL}).
- CTE theo thứ tự: `noi` (vế a: `project_links` status `noi` qua thẻ luật chưa đảo hoặc `can_cu='noi-tay'`, cộng
  `s08_project_links` `noi`; bỏ `can_cu='ung-vien'`), `thuoc_tinh` (bản `stg_s08_project` mới nhất mỗi dự án, `DISTINCT ON`
  theo `fetched_at DESC, snapshot_id DESC`; chuỗi rỗng và «KHÁC» → NULL), `quy_s08`, `quy_s09` (`v_s09_db_quy_can`), `quy`
  (chọn một nguồn), `tin` (`offer_registry_link.project_node_id` + bộ lọc công khai), `anh_xa` (VALUES từ Task 1).
- Đầu tệp: chú thích kiểu 148 (mục đích, spec, RESO, dòng lùi `DROP VIEW IF EXISTS project_public_profiles;`); `CREATE OR REPLACE
  VIEW`; `COMMENT ON VIEW`.

- [ ] **Viết test trước** theo ma trận AC-1 (11 ô, mỗi ô một dự án cấy, kỳ vọng có/không dòng + `eligibility_basis`), AC-2
  (bản chụp cũ/mới, `notSold`/`sold`, giá thiếu, S08+S09 khác ngày và cùng ngày, căn S16 có giá → không vào), AC-3 (mỗi chữ tiến
  độ và trạng thái bán; chữ lạ → NULL; mọi `code` trong YAML khớp `VALUES` của migration), cộng hai ca Review Focus 1–2.
  Dựng lược đồ tạm bằng `luocDoRieng` (`pipeline/lib/luoc-do-rieng.mjs`) + nạp chính tệp migration, như `pipeline/tests/gan-tin-ddl.itest.mjs`.
- [ ] Chạy (dưới s4 hoặc soát M5): `bash db/db-thu.sh oneinvest_suite_da13v --chay node --test --test-concurrency=1 pipeline/tests/trang-du-an.itest.mjs` — kỳ vọng FAIL (view chưa có).
- [ ] Viết migration.
- [ ] Chạy lại lệnh trên — kỳ vọng PASS. Áp migration hai lần lên DB lượt để chứng idempotent.
- [ ] Commit.

### Task 3: sync-cloud chép bảng hồ sơ (E14)

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`FILL` dòng 59: thêm `"project_public_profiles"` sau `"offer_registry_link"`; `CLOUD_ALLOW` nếu bảng cần danh sách cột)
- Create: `pipeline/sync-cloud-trang-du-an.test.mjs`

**Interfaces:**
- Consumes: Task 2 (tên cột).
- Test theo khuôn `sync-cloud-gan-tin.test.mjs`: `cloudGia` bắt các dòng gửi lên; kiểm (1) bảng có trong `FILL`; (2) ô chữ đi qua
  `cheDuLieu` (cấy tên nguồn vào `investor` → bị che); (3) cấy một cột mang tên nguồn → `assertNoSourceNames` đỏ; (4) `FILL`
  không có `project_links`, `s08_project_links`, `stg_*` so với `FILL` của `origin/main`.

- [ ] Viết test → chạy `bash db/db-thu.sh oneinvest_suite_da13s --chay node --test --test-concurrency=1 pipeline/sync-cloud-trang-du-an.test.mjs` → FAIL.
- [ ] Sửa `FILL` → PASS. Commit.

### Task 4: DDL cloud catch-up + `ap.md` (E15)

**Files:**
- Create: `docs/ops/cloud-schema-catchup-<ngày>-trang-du-an.sql` (khuôn `cloud-schema-catchup-2026-12-01-gan-tin.sql`: `CREATE TABLE IF NOT EXISTS project_public_profiles (…)` cùng cột/kiểu với view, quyền đọc cho vai app)
- Create: `_acceptance/trang-du-an-invest/ap.md` (năm mục: lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau — khuôn `_acceptance/gan-tin-len-cloud/ap.md`)
- Create: `pipeline/tests/trang-du-an-ddl.itest.mjs`

- [ ] Test: cột và kiểu của bảng catch-up khớp `information_schema` của view (dựng bằng migration Task 2); `ap.md` có đủ năm tiêu đề.
- [ ] Viết hai tệp → `bash db/db-thu.sh oneinvest_suite_da13d --chay node --test --test-concurrency=1 pipeline/tests/trang-du-an-ddl.itest.mjs` → PASS. Commit.

### Task 5: Loader + trang thật (E4–E7, E10)

**Files:**
- Create: `app/src/lib/projects-public.ts`
- Modify: `app/src/app/(app)/[country]/[market]/projects/[projectSlug]/page.tsx` (bỏ `PROTO_PROJECTS`, `?proto=`)
- Create: `app/src/app/(app)/[country]/[market]/projects/[projectSlug]/not-found.tsx` («Không tìm thấy dự án» + nút về thị trường)
- Modify: `app/src/components/project/project-offers.tsx` (vùng tin bọc Suspense + `RegionError` từ `@/components/states/region-error`)
- Delete: `app/src/components/project/proto-data.ts`
- Create: `app/tests/trang-du-an-invest.test.tsx`

**Interfaces:**
- Produces:
  - `getPublicProject(slug: string): Promise<ProjectView | null>` — đọc một dòng `project_public_profiles` theo `slug` (slug
    kiểm `^[a-z0-9-]{1,120}$` trước khi truy vấn, sai → `null`), cộng toà (`registry_buildings`), phân khu (`asset_nodes`
    con), tên phường/thị trường; `offerCount` từ `countProjectOffers`.
  - `countProjectOffers(projectNodeId: string): Promise<{ sale: number; rent: number }>` và
    `getProjectOffers(projectNodeId: string, kind: "sale" | "rent", page: number): Promise<PublicOffer[]>` — dùng `VISIBLE` +
    `whereOf` của `lib/offers-public.ts` (xuất thêm nếu cần), `DISTINCT` theo tin, 24 tin/trang (`PROJECT_OFFERS_PAGE`).
  - `ProjectView` giữ nguyên `components/project/project-types.ts`.
- Trang: `generateMetadata` giữ `robots: noindex`; slug không có → `notFound()`; thị trường sai → `permanentRedirect` (308).

- [ ] Viết test trước theo khuôn `app/tests/can-gia-tot-biet-can.test.tsx` (lược đồ tạm + migration Task 2 + render server
  component bằng JSDOM): AC-4 (đủ ô, ô thiếu ghi «Chưa có thông tin», dòng nguồn chỉ khi có giá/quỹ), AC-5 (năm loại slug
  hỏng → 404; thị trường sai → 308; `noindex`), AC-6 (tin gắn ở bốn mức; tin S02, S08 không có; 24/trang; đổi tab về trang 1;
  Review Focus 3–5), AC-7 (HTML và payload RSC không có `S0x`, tên nguồn, SĐT), AC-8 (bảy `ST-*`).
- [ ] `cd app && bash ../db/db-thu.sh oneinvest_suite_da13 --chay node --import tsx --test --test-concurrency=1 tests/trang-du-an-invest.test.tsx` → FAIL.
- [ ] Viết loader, nối trang, xoá `proto-data.ts` → PASS. `cd app && npx tsc --noEmit && npm run lint`.
- [ ] Commit.

### Task 6: Tên dự án thành liên kết (E16)

**Files:**
- Modify: `app/src/lib/offers-public.ts` (`PROJECT_JOIN`/`rankFields`: thêm `projectSlug` khi dự án có dòng `project_public_profiles`, không thì `null`)
- Modify: `app/src/components/listing/offer-card.tsx:73`, `app/src/components/listing/offer-body.tsx:104–107`
- Test: thêm ca vào `app/tests/trang-du-an-invest.test.tsx`

**Interfaces:**
- Consumes: Task 5 (route). Produces: `PublicOffer.projectSlug: string | null`; liên kết `${marketPath}/projects/${projectSlug}`.

- [ ] Test: dự án có hồ sơ → `<a href=".../projects/<slug>">`; không có → chữ thường như trước. FAIL → sửa → PASS. Commit.

### Task 7: Thuật ngữ, route, thước quét (E8, E12, E13) — độc lập

**Files:**
- Modify: `CONTEXT.md:49–52` (mục «Dự án» thêm `- Slug URL: \`projects\``; thêm mục «Trang dự án»: nhãn · code `project-page` · slug · định nghĩa · `_Avoid_`)
- Modify: `.claude/skills/onehub-ui/routes.md` (dòng route mới, khuôn dòng 52)
- Modify: `scripts/quet-ten-nguon-html.mjs:19` (`TRANG` thêm một đường dự án đạt, lấy động từ `project_public_profiles` như các trang khác lấy id) + `scripts/quet-ten-nguon-html.test.mjs` (cấy tên nguồn vào `investor` → đỏ)

- [ ] `node --test scripts/quet-ten-nguon-html.test.mjs` và thước slug (`config:executors.test.ui_route_slugs`) — trước FAIL (route-slugs đỏ hôm nay vì thiếu `projects`), sau PASS. Commit.

### Task 8: Probe đếm độc lập (E17, E18)

**Files:**
- Create: `_acceptance/trang-du-an-invest/probes/dem-du-an-dat.sql`, `probes/dem-tin-du-an.sql` (tự viết bộ lọc công khai và
  đường gắn tin từ `offer_project`, `offer_building`, `offer_unit`; không đọc view của hàng, view 148, lib app)
- Create: `probes/do-may-thu.mts` (loader thật so hai câu đếm, lệch 0; đếm theo nguồn vế a; đích 417 ±5%), `probes/do-cloud.mjs`
  (sau áp DDL + triển khai, chỉ đọc; `status: not-run` trong lượt chấm)

- [ ] Viết bốn tệp; chạy `da13_dem` trên M5 (bản chép DB máy thu, READ ONLY). Commit.

---

## Thứ tự và độc lập

| Task | Phụ thuộc | Độc lập |
|---|---|---|
| 1 | — | không (Task 2 cần) |
| 2 | 1, số migration | không |
| 3 | 2 | có, song song với 4, 5 |
| 4 | 2 | có |
| 5 | 2 | có |
| 6 | 5 | không |
| 7 | — | có |
| 8 | 2, 5 | không |

Hàng T3: kế hoạch này chờ Cổng 1.5 (Mạnh duyệt) trước khi viết mã. Vùng và số migration đã có. Task 1, 2, 4, 5, 7, 8 làm được
ngay sau Cổng 1.5; Task 3 chờ HT10 vào `main`.
