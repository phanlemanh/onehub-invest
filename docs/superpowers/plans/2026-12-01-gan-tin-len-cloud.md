# VT1 gan-tin-len-cloud Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tin trên cloud mang nơi gắn danh bạ đã phân xử (UPI, SubId, mức gắn, cờ xung đột) và một bảng toà tối thiểu, ghép bằng UPI theo RESO DD 2.1.

**Architecture:** Migration 148 tạo hai VIEW ở máy thu (`offer_registry_link`, `registry_buildings`) đọc ba view gắn sẵn có. `sync-cloud` thêm hai tên vào FILL như bảng tuỳ chọn, bảng gắn là con của tin sống và loại tin đọc từ ảnh (GT9). Cloud nhận hai BẢNG qua tệp DDL catchup, chỉ áp theo `ap.md` sau lời Mạnh (đã có ở Cổng Phạm vi 01/12, nêu lại lúc áp).

**Tech Stack:** PostgreSQL 16 + PostGIS (máy thu :5433), Node .mjs (`pg`, `node:test`), Supabase Management API (chỉ ở lượt áp).

**Spec:** `docs/superpowers/specs/2026-12-01-gan-tin-len-cloud-design.md` · hợp đồng `_acceptance/gan-tin-len-cloud/contract.md` · evals `_acceptance/gan-tin-len-cloud/evals.yaml`

## Global Constraints

- Phần chạm `pipeline/sync-cloud.mjs` (Task 3) làm SAU khi GT9 (`feat/bai-anh-thanh-tin-s03`) vào main; khi đó GỘP `origin/main` vào nhánh (merge), KHÔNG rebase, không force-push — nhánh đã đẩy, hồ sơ ghim theo sha (GS 01/12).
- Migration số **148** (GS cấp 01/12), tên `db/migrations/148_gan_tin_len_cloud.sql`; `CREATE OR REPLACE VIEW`, chạy lại được; không sửa migration đã commit.
- Không DDL cloud, không ghi cloud trong mọi task; test dùng exec cloud GIẢ. Lệnh đo cloud (E9) chỉ `SELECT` trong `BEGIN READ ONLY`.
- Tầng A không rời máy: tên toà đi qua bộ che HT26 + bộ soát mọi bảng FILL như mọi bảng; không thêm ngoại lệ.
- Tên cột theo RESO: `universal_property_id`, `universal_property_sub_id`, `unit_floor_location`, `building_name`; khoá nội bộ giữ tên máy thu (`building_key`, `stack_key`, `unit_key`, `project_node_id`, `subzone_node_id`, `region_node_id`).
- Thứ tự tên toà: `["S09", "S08", "S16", "S03"]` (cùng `THU_TU_TEN` ở `data-api/src/routes/properties.ts`); cùng nguồn nhiều bí danh → bí danh `first_seen` nhỏ nhất, rồi `id` nhỏ nhất.
- Tập đếm chung (E1, E8, E9): tin sống của `sale_offers` (khuôn `CHILD_OF_LIVE`), trừ `s03_image_offer_ids` khi view đó có; in cả đếm cộng dồn «có ≥ mức X» và đếm loại trừ theo `muc`.
- Test DB chạy qua `bash db/db-thu.sh oneinvest_suite_vt1* --chay …` (khoá trong `_acceptance/config.yaml`); trên Mac mini chỉ khi GS cho (đường nền/soát chạy M5).

## Review Focus

- Tin trỏ toà đã nghỉ/gộp: view không được phát UPI của toà không `active` (mồ côi khi ghép trên cloud) — ca `VT1-AC-2/toa-nghi` + đếm mồ côi ở Task 1.
- Tin có cả dự án theo bài lẫn xung đột toà: một dòng, `muc = 'du_an'`, `xung_dot = true`, `xung_dot_muc = 'toa'` — ca `VT1-AC-2/xung-dot-toa` ở Task 1.
- Tin đọc từ ảnh có dòng gắn: không lên payload — ca `VT1-AC-4/tin-anh` ở Task 3.
- Cloud chưa áp DDL: lượt sync không dừng, đúng một dòng mỗi bảng — ca `VT1-AC-4/cloud-thieu-bang` ở Task 3.
- Toà hai bí danh cùng nguồn: tên bất biến theo thứ tự chèn — ca `VT1-AC-3/cung-nguon` ở Task 1.

---

### Task 1: Migration 148 — hai view và ma trận view (E2, E3)

**independent:** false (mọi task sau đọc hai view) · **phục vụ:** E2, E3 (AC-2, AC-3)

**Files:**
- Create: `db/migrations/148_gan_tin_len_cloud.sql`
- Test: `pipeline/scripts/gan-tin-len-cloud.test.mjs`

**Interfaces:**
- Produces: view `offer_registry_link(offer_id text PK-logic, muc text CHECK IN ('du_an','phan_khu','toa','truc','can') NULL khi chỉ xung đột, project_node_id bigint, project_evidence text, subzone_node_id bigint, universal_property_id text, building_key text, stack_key text, unit_floor_location text, unit_key text, universal_property_sub_id text, xung_dot boolean NOT NULL, xung_dot_muc text)`; view `registry_buildings(building_key text, universal_property_id text, region_node_id bigint, building_name text, iso_region text, catalog_tier text)`.

- [ ] **Step 1: Viết test hỏng.** `before`: đọc và chạy `db/migrations/148_gan_tin_len_cloud.sql` trên `DATABASE_URL`, rồi dựng lược đồ cấy trong một giao dịch ROLLBACK cho mỗi ca: `buildings`/`stacks`/`units`/`registry_aliases`/`asset_nodes` qua INSERT thật, phát biểu qua `field_assertions` với `rule_id` của bộ ghép (`ghep-toa-cot`, `ghep-can-truc-tang`), `sale_offers` qua bảng nền của view tin sống. Chín ca `VT1-AC-2/<ô>`: `du-an-bai`, `du-an-ma-s06`, `phan-khu`, `toa`, `truc`, `can`, `xung-dot-du-an`, `xung-dot-toa`, `toa-nghi`; ca `VT1-AC-2/mo-coi` đếm `universal_property_id NOT IN (SELECT … FROM registry_buildings)` và nút không có ở `asset_nodes` = 0. Ca `VT1-AC-3/*`: `mot-dong-moi-toa-active`, `uu-tien-S08-hon-S16-S03`, `chi-S03`, `khong-ten-null`, `cung-nguon` (hai bí danh S08, chèn hai thứ tự, cùng tên cũ nhất), `vung-theo-v_toa_nut_vung`, `khop-data-api` (gọi hàm chọn tên trích ra ở Step 3 trên cùng bộ toà, so kết quả).
- [ ] **Step 2: Chạy, thấy đỏ.** `bash db/db-thu.sh oneinvest_suite_vt1 --chay node --test --test-concurrency=1 pipeline/scripts/gan-tin-len-cloud.test.mjs` → FAIL «relation "offer_registry_link" does not exist».
- [ ] **Step 3: Viết migration 148.** `offer_registry_link` = FULL JOIN theo `offer_id` của `offer_project` (status `mot_du_an` → phần dự án; `xung_dot` → cờ mức `du_an`), `offer_building` (`gan/toa` → UPI + key; `gan/vung` → `subzone_node_id`; `xung_dot` → cờ mức `toa`), `offer_unit` (`truc` → `stack_key`, `universal_property_sub_id = stack_key`; `can` → `unit_key`, `unit_floor_location = floor`, `universal_property_sub_id = units.sub_id`; `xung_dot` → cờ mức `can`), chỉ tin có trong `sale_offers`; `muc` = mức sâu nhất có phần gắn. `registry_buildings` = `buildings WHERE status='active'` JOIN `v_toa_nut_vung` + tên chọn bằng `DISTINCT ON (object_key) … ORDER BY array_position(ARRAY['S09','S08','S16','S03'], source), first_seen, id` trên `registry_aliases kind='ten' AND retired_at IS NULL`. Header theo `/new-migration`, `COMMENT ON VIEW` nêu VT1 và «chỉ đọc, sync lên cloud thành bảng».
- [ ] **Step 4: Chạy lại, xanh;** phá thử: đổi nguồn UPI sang giá trị phát biểu (bỏ JOIN `buildings.status='active'`) → ca `toa-nghi` và `mo-coi` đỏ nêu UPI; hoàn lại.
- [ ] **Step 5: Commit** `feat(db): VT1 migration 148 view offer_registry_link, registry_buildings (gan-tin-len-cloud)`.

### Task 2: Hàm đếm chung và lệnh đo (E1)

**independent:** false (dùng view Task 1; Task 3, 4 dùng lệnh này) · **phục vụ:** E1, E8, E9 (AC-1, AC-8, AC-9)

**Files:**
- Create: `pipeline/scripts/do-gan-tin-cloud.mjs`
- Test: ca `VT1-AC-1/*` thêm vào `pipeline/scripts/gan-tin-len-cloud.test.mjs`

**Interfaces:**
- Produces: `export async function demTheoMuc(query: (sql) => Promise<rows>, { coAnh: boolean }): Promise<{ congDon: Record<Muc, number>, loaiTru: Record<Muc, number>, xungDot: number, moCoi: { upi: number, nut: number } }>` — một câu SQL dùng được cả máy thu lẫn cloud (chỉ đọc bảng/view mang tên `offer_registry_link`, `registry_buildings`, `sale_offers`, `asset_nodes`); `export async function demThang(query, { coAnh })` cùng kiểu trả về, đếm từ ba view gắn gốc (chỉ máy thu). CLI: `--chi-may-thu --doi-chieu` (E1: `REPEATABLE READ READ ONLY`, so `demTheoMuc` với `demThang`, in bảng nguồn × loại × mức, thoát 1 khi lệch; `--thu-pha` chạy ca đỏ trên bản sao view thả `status='gan'`), `--kho-doi-chieu` (Task 3), `--hai-phia` (Task 4).

- [ ] **Step 1: Test hỏng** `VT1-AC-1/hai-kieu-dem` (lược đồ cấy Task 1: cộng dồn `toa` = 2 khi một tin `toa` + một tin `can`; loại trừ `toa` = 1), `VT1-AC-1/khop-dem-thang`, `VT1-AC-1/tin-anh-loai` (cấy view `s03_image_offer_ids` chứa một tin → không đếm).
- [ ] **Step 2: Đỏ** — module chưa có.
- [ ] **Step 3: Viết** hai hàm + CLI; `coAnh` dò bằng `to_regclass('s03_image_offer_ids')` (cùng cách `locTinAnh` của GT9; dùng thẳng `locTinAnh` khi import được).
- [ ] **Step 4: Xanh;** chạy thật chỉ đọc trên máy thu: `node pipeline/scripts/do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu` sau khi áp 148 vào DB thử (không áp vào `oneinvest` chung trước gộp) — ghi số vào sổ chạy thử của `ap.md`.
- [ ] **Step 5: Commit** `feat(pipeline): VT1 hàm đếm chung theo mức gắn (gan-tin-len-cloud)`.

### Task 3: sync-cloud chở hai bảng (E4, E5, E6, E8)

**independent:** false (trùng `pipeline/sync-cloud.mjs` với GT9 — chỉ làm sau khi GT9 ở main) · **phục vụ:** E4, E5, E6, E8 (AC-4, AC-5, AC-6, AC-8)

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`FILL`, `CHILD_OF_LIVE`, `BANG_TUY_CHON`, `IMAGE_ONLY_ROWS`, `leakGate` checks)
- Modify: `pipeline/scripts/do-gan-tin-cloud.mjs` (`--kho-doi-chieu`)
- Test: `pipeline/sync-cloud-gan-tin.test.mjs`

**Interfaces:**
- Consumes: hai view Task 1; `demTheoMuc` Task 2; `syncOnce`, `runKho`, `leakGate`, `localReadSql`, `locTinAnh` sẵn có.
- Produces: `FILL` chứa `"registry_buildings"` (sau `asset_nodes`) và `"offer_registry_link"` (sau `offer_price_rank`); `CHILD_OF_LIVE.offer_registry_link = ["offer_id","sale_offers","offer_id"]`; `BANG_TUY_CHON` hai mục trỏ `docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql`; `IMAGE_ONLY_ROWS.offer_registry_link = offer_id NOT IN (TIN_ANH)`; `leakGate` checks thêm `field_assertions`, `registry_aliases`, `offer_project`, `offer_building`, `offer_unit`.

- [ ] **Step 1: Test hỏng** — `VT1-AC-4/trong-fill`, `VT1-AC-4/tin-nghi` (localReadSql thật trên lược đồ cấy), `VT1-AC-4/tin-anh`, `VT1-AC-4/cloud-thieu-bang` (exec giả không có hai bảng → `syncOnce` xong, đúng một dòng cảnh báo mỗi bảng chứa tên tệp catchup, các bảng khác có câu stage); `VT1-AC-5/che-ten-toa` (token từ `source_registry` của DB lượt cấy vào `registry_aliases kind='ten'` → payload chỉ còn mã S0x, `findSourceNames` = 0), `VT1-AC-5/tat-che-dung` (che=false → PhaseError pha scan «registry_buildings.building_name», exec không nhận câu stage); `VT1-AC-6/<bảng>/<vắng|rỗng|có-dòng>` ma trận 5 × 3 với exec giả.
- [ ] **Step 2: Đỏ.**
- [ ] **Step 3: Sửa `sync-cloud.mjs`** theo Interfaces; thêm `--kho-doi-chieu` vào lệnh đo: gọi `runKho` với hook trả số dòng payload hai bảng, so với `demTheoMuc`/`count(*) registry_buildings`, in thời gian đọc hai bảng, thoát 1 khi > 30 s hay lệch.
- [ ] **Step 4: Xanh;** phá thử: gỡ mục `CHILD_OF_LIVE` → `tin-nghi` đỏ; gỡ `IMAGE_ONLY_ROWS` → `tin-anh` đỏ; gỡ một bảng khỏi `leakGate` → ô `có-dòng` của bảng đó đỏ; hoàn lại. Chạy `sync-cloud-che.test.mjs` cũ vẫn xanh.
- [ ] **Step 5: Commit** `feat(pipeline): VT1 sync-cloud chở bảng gắn tin và bảng toà (gan-tin-len-cloud)`.

### Task 4: DDL cloud + ap.md + lệnh đo hai phía (E7, E9)

**independent:** false (cột lấy từ view Task 1, lệnh đo Task 2) · **phục vụ:** E7, E9 (AC-7, AC-9)

**Files:**
- Create: `docs/ops/cloud-schema-catchup-2026-12-01-gan-tin.sql`
- Create: `_acceptance/gan-tin-len-cloud/ap.md`
- Modify: `pipeline/scripts/do-gan-tin-cloud.mjs` (`--hai-phia`)
- Test: `pipeline/scripts/gan-tin-ddl.test.mjs`

**Interfaces:**
- Consumes: cột hai view (Task 1, đọc `information_schema.columns`); `demTheoMuc` (Task 2); `mgmtExec` của `sync-cloud.mjs` (chỉ `--hai-phia`).
- Produces: hai `CREATE TABLE IF NOT EXISTS` (PK `offer_id`, PK `building_key`, `UNIQUE (universal_property_id)`), không FK, `REVOKE ALL … FROM anon, authenticated`, `COMMENT ON TABLE`.

- [ ] **Step 1: Test hỏng** `VT1-AC-7/ap-hai-lan` (áp tệp hai lần lên schema tạm `vt1d_<pid>` trên DB lượt), `VT1-AC-7/cot-khop-view` (tên + kiểu, chiều đỏ: thêm cột vào bản sao view → ca nêu tên cột), `VT1-AC-7/khong-fk`, `VT1-AC-7/revoke`, `VT1-AC-7/chi-hai-bang` (đếm `pg_class` trước/sau), `VT1-AC-7/ap-md-nam-muc` (năm tiêu đề: «Lệnh áp», «Số chạy thử», «Sao lưu trước», «Cách lùi», «Lệnh kiểm sau»).
- [ ] **Step 2: Đỏ.**
- [ ] **Step 3: Viết** tệp catchup, `ap.md` (số chạy thử từ Task 2 Step 4; lệnh kiểm sau = `node pipeline/scripts/do-gan-tin-cloud.mjs --hai-phia`), và `--hai-phia`: máy thu `demTheoMuc` + cloud `demTheoMuc` qua `mgmtExec` trong `BEGIN READ ONLY`, cộng đếm năm bảng cấm trên cloud = 0, lệch cho phép ≤ số tin `first_seen` giữa hai lần đọc.
- [ ] **Step 4: Xanh;** `--hai-phia` không chạy ở bước này (E9 `not-run`, chạy ở lượt áp).
- [ ] **Step 5: Commit** `feat(ops): VT1 DDL cloud hai bảng, tờ áp, lệnh đo hai phía (gan-tin-len-cloud)`.

### Kết S3

- [ ] `/verify` cho `pipeline` (typecheck không áp; `npm run test:a`/`test:b` chạy ở M5 hay dưới khoá theo GS), rồi đặt `status: implemented` và vào S4.
