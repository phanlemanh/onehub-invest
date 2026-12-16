# DN4 danh bạ lên cloud — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đối tác gọi vnre.io tìm được dự án (`/v1/projects`) rồi tra toà, căn (`/v1/properties`) mà cloud chỉ giữ bản chiếu danh bạ, không giữ mã hay tên nguồn ở chữ rõ.

**Architecture:** Khuôn VT1: máy thu dựng VIEW chiếu (migration 173), `sync-cloud` chép trọn thành BẢNG trên cloud, route data-api đọc bản chiếu ở mọi nơi. Mã nguồn chỉ có mặt dưới dạng HMAC-SHA256 (khoá ở GUC DB máy thu và biến môi trường data-api). `/v1/projects` đọc `asset_nodes`, `project_public_profiles` (đã trên cloud) và bản chiếu toà.

**Tech Stack:** PostgreSQL 16 + pgcrypto (view), Node `.mjs` (`pipeline/sync-cloud.mjs`, `node:test`), data-api Hono + `pg` (TypeScript strict, `node --import tsx --test`).

**Duyệt:** Gate 1.5 — Mạnh 16/12 («duyệt kế hoạch, cho nới paths»).

**Spec:** `docs/superpowers/specs/2026-12-16-danh-ba-len-cloud-design.md` · hợp đồng `_acceptance/danh-ba-len-cloud/contract.md` (12 AC, đã duyệt 16/12) · evals `_acceptance/danh-ba-len-cloud/evals.yaml` (E1–E16) · lệnh chấm: khoá `dn4_*` trong `_acceptance/config.yaml`.

## Global Constraints

- Migration: đúng một tệp `db/migrations/173_danh_ba_len_cloud.sql` (số giám sát cấp 16/12); idempotent (`CREATE OR REPLACE VIEW`); không sửa migration đã commit. Tạo bằng skill `/new-migration`.
- `pipeline/sync-cloud.mjs` thuộc DN4 (giám sát phán 16/12); không đổi hành vi bảng khác ngoài năm bảng chiếu.
- Không bảng gốc nào lên cloud: `registry_aliases`, `field_assertions`, `offer_building`, `buildings`, `units`, `stg_*` giữ trong `leakGate`, không nới.
- Không cột nào của bản chiếu chứa mã nguồn ở chữ rõ; HMAC = `encode(hmac(<chữ chuẩn hoá>, <khoá>, 'sha256'), 'hex')`, chữ chuẩn hoá = `upper(btrim(x))`; bên JS `createHmac('sha256', key).update(x, 'utf8').digest('hex')` — hai bên phải ra cùng chuỗi.
- Khoá HMAC: máy thu đọc `current_setting('onehub.danh_ba_khoa', true)`; data-api đọc `process.env.DANH_BA_HMAC_KEY`. Khoá KHÔNG vào kho, không vào commit, không in ra log; test dùng khoá thử sinh ngẫu nhiên mỗi lượt.
- Luật L4: toà có căn active mang phát biểu `Unit.property_type = 'house'` (chưa rút) không vào bản chiếu, cùng mọi căn của nó.
- Không chạy test chạm DB :5433 trên Mac mini khi chưa giữ s4; suite chạy qua `bash db/db-thu.sh oneinvest_suite_dn4* --chay …` (khoá `dn4_*`), giám sát xếp lên M5.
- Không áp DDL cloud, không chạy sync thật, không deploy, không đặt biến môi trường Vercel: mỗi việc cần lời riêng của Mạnh (ghi trong `ap.md`, Task 7).
- Kho công khai: không đưa tên nguồn thật, IP, tên máy vào commit, test hay thông điệp lỗi.
- Commit theo Conventional Commits, đuôi `(danh-ba-len-cloud)`.

## Review Focus

1. **Khoá HMAC lệch giữa máy thu và data-api** → `/lookup` trả rỗng im lặng và mã nguồn lọt qua chặn 400. Ca: `properties-ban-chieu.test.ts` «khoá lệch» khẳng định danh sách 503 không xảy ra nhưng `do-danh-ba-cloud.mjs` (Task 7) tra một căn mẫu biết trước và exit 1 khi rỗng; `ap.md` ghi bước kiểm sau ấy.
2. **Khoá HMAC vắng ở máy thu** → view ra `code_hmac` NULL. Ca Task 2 «khoá vắng»: soát trước khi gửi dừng lượt, không gửi bảng băm rỗng.
3. **Mã nguồn khách gõ chữ thường hay có khoảng trắng** → vẫn 400. Ca Task 4 «mã chữ thường, có khoảng trắng».
4. **Dự án chỉ có toà dưới phân khu** (không toà gắn thẳng nút dự án) → vẫn có trong `/v1/projects`, `buildingCount` gồm toà phân khu. Ca Task 5 thuộc E16.
5. **Tên toà phụ** (31 toà có ≥ 2 tên) → `/lookup` theo tên phụ vẫn ra căn như route cũ. Ca Task 4 «tên phụ» + so route cũ (Task 6).

## Đổi `paths` của eval đã ký (cần Mạnh duyệt ở Gate 1.5)

Chỉ NỚI danh sách tệp mà eval coi là «đã chạm» (eval chạy lại nhiều hơn, không bao giờ ít hơn); lệnh, kỳ vọng và chiều đỏ không đổi:
E6, E7, E10 thêm `data-api/test/ban-chieu-db.ts`; E15, E16 thêm `data-api/src/contract/project.ts`, `data-api/src/contract/route-layers.ts`,
`data-api/test/ban-chieu-db.ts`; E2, E14 thêm `pipeline/scripts/dem-danh-ba-cloud.mjs`; E11 thêm `pipeline/scripts/so-route-danh-ba.mjs`. Thêm bảng chiếu thứ năm
`registry_building_names` (tên phụ của 31 toà, để `/lookup` theo tên phụ không hỏng) — AC-1 đếm ba view như đã ký; bảng thứ năm được
Task 1 đếm thêm, Task 2 soát như bốn bảng kia.

---

## Cấu trúc tệp

| Tệp | Việc | Task |
|---|---|---|
| `db/migrations/173_danh_ba_len_cloud.sql` | năm view chiếu | 1 |
| `pipeline/tests/danh-ba-len-cloud.itest.mjs` | E1, E8 | 1 |
| `pipeline/scripts/danh-ba-cloud-db.sh` | `dem` (E2, E14) · `dung` (E11) | 1, 6 |
| `pipeline/scripts/dem-danh-ba-cloud.mjs` | đếm + quét 424.324 mã | 1 |
| `pipeline/sync-cloud.mjs` | FILL, BANG_TUY_CHON, cột cho phép, soát bản chiếu | 2 |
| `pipeline/sync-cloud-danh-ba.test.mjs` | E3, E4, E9 | 2 |
| `docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql`, `docs/ops/cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql` | DDL + quyền cloud | 3 |
| `pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs` | E5 | 3 |
| `data-api/src/routes/properties.ts` | đổi sang bản chiếu; xuất hàm dùng chung cho `/v1/projects` | 4 |
| `data-api/test/ban-chieu-db.ts` (mới), `data-api/test/properties-ban-chieu.test.ts` | E6, E7, E10 | 4 |
| `data-api/src/contract/project.ts`, `data-api/src/routes/projects.ts` (mới), `data-api/src/app.ts`, `data-api/src/contract/openapi.ts`, `data-api/src/contract/route-layers.ts`, `data-api/src/docs/tham-chieu.ts` | `/v1/projects` | 5 |
| `data-api/test/projects.test.ts` | E15, E16 | 5 |
| `pipeline/scripts/so-route-danh-ba.mjs` | E11 | 6 |
| `pipeline/scripts/do-danh-ba-cloud.mjs`, `.test.mjs`, `_acceptance/danh-ba-len-cloud/ap.md` | E12, E13 | 7 |

Thứ tự: 1 → (2, 3, 4 song song được sau 1) → 5 (cần 4) → 6 (cần 4) → 7 (cần 3, 4, 5).

---

### Task 1: năm view chiếu trên máy thu (migration 173)

`independent: false` (mọi task sau dùng tên cột ở đây) · phục vụ E1, E2, E8, E14

**Files:**
- Create: `db/migrations/173_danh_ba_len_cloud.sql`
- Create: `pipeline/tests/danh-ba-len-cloud.itest.mjs`
- Create: `pipeline/scripts/danh-ba-cloud-db.sh`, `pipeline/scripts/dem-danh-ba-cloud.mjs`

**Interfaces — Produces (tên và kiểu cột, mọi task sau dùng đúng chữ này):**
- `registry_buildings` (THAY bản 148, giữ nguyên sáu cột và thứ tự: `building_key text, universal_property_id text, region_node_id bigint, building_name text, iso_region text, catalog_tier text`) — thêm điều kiện `building_key NOT IN (toà L4)`.
- `registry_building_names(building_key text, name text)` — mọi bí danh `kind = 'ten'`, `retired_at IS NULL` của toà trong `registry_buildings`, `DISTINCT`.
- `registry_units(unit_key text, building_key text, floor <kiểu units.floor>, status text, merged_into text, living_area text, bedrooms_total text, bathrooms_total_integer text, property_type text)` — căn `status IN ('active','merged')` có `building_key` trong `registry_buildings`; bốn cột thuộc tính tên = trường phát biểu trong `UNIT_KEYS` của `data-api/src/contract/property.ts` (đối chiếu lúc viết; đổi tên cột theo đúng trường đó), lấy bằng `LEFT JOIN LATERAL` mỗi căn theo đúng luật thắng của `thuocTinhCan` (`properties.ts:200`: `resource_name='Unit'`, chưa rút, `method <> 'registry_inherit'`, xếp bậc bằng chứng fact>observed>khác rồi `observed_at`, `id` giảm).
- `registry_code_hashes(code_hmac text, unit_code_hmac text, object_key text, building_key text)` — bí danh `kind='ma_nguon'`, `retired_at IS NULL`, `source ~ '^S[0-9]{2}$'`, của toà trong `registry_buildings` hoặc căn active trong `registry_units`; `building_key` = chính toà hoặc toà của căn; `unit_code_hmac` = HMAC của `upper(btrim(split_part(value,'/',2)))`, NULL khi phần ấy rỗng. Khoá: `current_setting('onehub.danh_ba_khoa', true)`.
- `registry_building_listing_counts(building_key text, active_listing_count integer)` — đúng luật `bangSoTin` (`properties.ts:74-86`), chỉ toà trong `registry_buildings`, không cột `offer_id`.
- Toà L4 viết một lần trong migration làm CTE/view phụ `v_toa_l4(building_key)` (không lên cloud, không vào FILL).

- [ ] **Step 1: Viết test đỏ `pipeline/tests/danh-ba-len-cloud.itest.mjs`** (khuôn `pipeline/tests/gan-tin-len-cloud.itest.mjs`; từ chối DB không phải `oneinvest_suite_*`; áp tệp migration trong lượt; `SET onehub.danh_ba_khoa` = khoá thử ngẫu nhiên):
  - `DN4-AC-1/dem`: số dòng từng view = câu đếm độc lập trên bảng gốc (viết lại luật trong test, không gọi view).
  - `DN4-AC-1/thuoc-tinh`: mẫu 200 căn (`ORDER BY md5(unit_key) LIMIT 200`) — bốn cột bằng kết quả câu `thuocTinhCan` chạy riêng từng căn.
  - `DN4-AC-1/hmac`: một dòng `registry_code_hashes` bằng `createHmac` của chữ chuẩn hoá trong JS.
  - `DN4-AC-8/l4`: cấy toà + căn + phát biểu `property_type='house'` → toà vắng ở `registry_buildings`, `registry_building_names`, `registry_code_hashes`; căn vắng ở `registry_units`.
- [ ] **Step 2:** Chạy `config:executors.test.dn4_view` → FAIL (view chưa có).
- [ ] **Step 3:** Viết migration 173 bằng `/new-migration` theo Interfaces.
- [ ] **Step 4:** Chạy lại `dn4_view` → PASS.
- [ ] **Step 5: `dem-danh-ba-cloud.mjs` + `danh-ba-cloud-db.sh dem`** — in số dòng năm view và số đếm độc lập (khớp thì exit 0); quét mọi giá trị text của năm view (trừ cột `*_hmac`) với tập 424.324 mã đã chuẩn hoá bằng một câu SQL `JOIN` trên `upper(btrim(...))`, in số trùng (0 thì exit 0, khác thì exit 1, không in mã). Chiều đỏ (E14): cờ `--cay` cấy một mã vào `building_name` trong giao dịch rồi khẳng định exit 1.
- [ ] **Step 6:** Commit `feat(db): DN4 danh bạ lên cloud — năm view chiếu, migration 173 (danh-ba-len-cloud)`.

### Task 2: sync-cloud chở bản chiếu

`independent: true` sau Task 1 · phục vụ E3, E4, E9

**Files:** Modify `pipeline/sync-cloud.mjs` (FILL dòng 62, BANG_TUY_CHON dòng 355, hàm mới) · Create `pipeline/sync-cloud-danh-ba.test.mjs`

**Interfaces — Produces:**
- `FILL` thêm, ngay sau `"registry_buildings"`: `"registry_building_names"`, `"registry_units"`, `"registry_code_hashes"`, `"registry_building_listing_counts"`.
- `BANG_TUY_CHON` thêm bốn bảng trên → `"docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql"` (`registry_buildings` giữ tệp cũ; cột không đổi nên không cần DDL).
- `export const COT_BAN_CHIEU: Readonly<Record<string, string[]>>` — năm bảng chiếu → đúng danh sách cột Task 1.
- `export async function soatBanChieu(local, fill = FILL): Promise<void>` — gọi trong `syncOnce` TRƯỚC pha che/scan; ném `PhaseError("ban-chieu", …)` khi: (a) bảng chiếu có cột ngoài `COT_BAN_CHIEU`; (b) `registry_code_hashes` có dòng `code_hmac IS NULL` (khoá vắng); (c) giá trị text của bảng chiếu trùng một mã nguồn sống đã chuẩn hoá; (d) toà trong `registry_buildings` thuộc `v_toa_l4`. Thông điệp nêu `<bảng>.<cột>` và số dòng, không giá trị.
- Tên nguồn thật trong `building_name`/`name`: giữ đường che có sẵn (`cheDuLieu`) như VT1 — bật che thì payload mang mã S0x, tắt che thì dừng ở pha `scan`.

- [ ] **Step 1: Test đỏ** (khuôn `pipeline/sync-cloud-gan-tin.test.mjs`: lược đồ phủ + exec cloud giả):
  - `DN4-AC-3/fill`: một lượt có năm bảng → payload năm bảng đủ dòng.
  - `DN4-AC-3/cloud-thieu-bang`: catalog cloud giả thiếu `registry_units` → một dòng báo nêu tệp catchup, bảng khác vẫn nạp.
  - `DN4-AC-3/leakgate`: `leakGate` vẫn báo khi `registry_aliases`, `field_assertions`, `offer_building`, `stg_x` có dòng (bốn ca).
  - `DN4-AC-2/ma-chu-ro`: cấy mã sống vào `registry_building_names.name` → pha `ban-chieu`, 0 câu nạp.
  - `DN4-AC-2/cot-la`: thêm cột `ma_tam text` vào bảng phủ → pha `ban-chieu`, thông điệp có `registry_units.ma_tam`.
  - `DN4-AC-2/ten-nguon`: tên nguồn thật vào `building_name` → che bật: payload sạch (`findSourceNames` = 0); che tắt: pha `scan`, thông điệp không chứa tên.
  - `DN4-AC-2/khoa-vang`: `code_hmac` NULL một dòng → pha `ban-chieu`.
  - `DN4-AC-8/soat-l4`: chép một toà L4 thẳng vào bảng phủ `registry_buildings` → pha `ban-chieu`.
- [ ] **Step 2:** `config:executors.test.dn4_sync` → FAIL.
- [ ] **Step 3:** Sửa `sync-cloud.mjs` theo Interfaces.
- [ ] **Step 4:** `dn4_sync` → PASS; chạy thêm `pipeline/sync-cloud-gan-tin.test.mjs`, `sync-cloud-trang-du-an.test.mjs` cùng DB lượt → vẫn PASS.
- [ ] **Step 5:** Commit `feat(pipeline): DN4 danh bạ lên cloud — sync chở bản chiếu, soát mã và L4 (danh-ba-len-cloud)`.

### Task 3: DDL và quyền cloud

`independent: true` sau Task 1 · phục vụ E5

**Files:** Create `docs/ops/cloud-schema-catchup-2026-12-16-danh-ba-api.sql`, `docs/ops/cloud-grant-2026-12-16-danh-ba-api-sync-swap.sql`, `pipeline/tests/danh-ba-len-cloud-ddl.itest.mjs`

**Interfaces — Produces:** bốn bảng `CREATE TABLE IF NOT EXISTS` cột/kiểu đúng Task 1, khoá chính (`registry_building_names(building_key, name)`, `registry_units(unit_key)`, `registry_code_hashes(code_hmac, object_key)`, `registry_building_listing_counts(building_key)`); chỉ mục `registry_units(building_key)`, `registry_code_hashes(unit_code_hmac)`, `registry_code_hashes(building_key)`, `registry_building_names(building_key)`; `REVOKE ALL … FROM anon, authenticated`; không khoá ngoại. Tệp grant theo khuôn `docs/ops/cloud-grant-2026-12-01-gan-tin-sync-swap.sql`.

- [ ] **Step 1: Test đỏ** (khuôn `pipeline/tests/gan-tin-ddl.itest.mjs`, hàm `soCot`): `DN4-AC-4/cot` (cột bảng = cột view 173), `DN4-AC-4/hai-lan` (áp hai lần không lỗi), `DN4-AC-4/anon` (`has_table_privilege('anon', …)` false cả bốn), `DN4-AC-4/chi-muc` (bốn chỉ mục có mặt).
- [ ] **Step 2:** `config:executors.test.dn4_ddl` → FAIL.
- [ ] **Step 3:** Viết hai tệp SQL.
- [ ] **Step 4:** `dn4_ddl` → PASS.
- [ ] **Step 5:** Commit `feat(ops): DN4 danh bạ lên cloud — DDL và quyền cloud cho bản chiếu (danh-ba-len-cloud)`.

### Task 4: `/v1/properties` đọc bản chiếu

`independent: true` sau Task 1 · phục vụ E6, E7, E10

**Files:** Create `data-api/test/ban-chieu-db.ts`, `data-api/test/properties-ban-chieu.test.ts` · Modify `data-api/src/routes/properties.ts`, `data-api/src/docs/tham-chieu.ts` (câu 503), `data-api/test/properties.test.ts` và `data-api/test/dong-ba-route.test.ts` (chỉ phần dựng: đặt GUC + env khoá thử)

**Interfaces — Produces (xuất từ `data-api/src/routes/properties.ts`, để mọi tệp mã nằm trong `paths` của eval đã ký):**
- `gapChu(s: string): string` (giữ nguyên).
- `hmacMa(x: string): string | null` — `null` khi `DANH_BA_HMAC_KEY` vắng.
- `banChieuCoMat(bang: readonly string[]): Promise<boolean>` — `to_regclass` từng tên (không tiền tố schema) + khoá có mặt; nhớ 10 phút như cũ.
- `BANG_PROPERTIES = ["registry_buildings","registry_building_names","registry_units","registry_code_hashes","registry_building_listing_counts","asset_nodes","areas"] as const`.
- `laMaNguon(gtri: string[]): Promise<boolean>` — `code_hmac = ANY(hmac của upper(btrim(g)))`.
- `duAnTheo(vao: string): Promise<{ id: number } | "mo-ho" | null>` (chuyển nguyên).
- `toaCuaDuAn(duAnId: number): Promise<string[]>` — `registry_buildings` JOIN `asset_nodes` theo `region_node_id` (nút hiệu lực), cùng luật dự án hoặc phân khu con trực tiếp.
- `xoaBoNhoProperty(): void` giữ tên, xoá thêm bộ nhớ mới.
- `properties.ts`: mọi câu đọc `buildings`→`registry_buildings` (`upi`→`universal_property_id`, bỏ lọc `status`), tên toà = `building_name` (bỏ `CAU_TEN_TOA`), số căn từ `registry_units` (`status='active'`), số tin từ `registry_building_listing_counts`, thuộc tính căn từ cột `registry_units`, tên phụ ở `/lookup` từ `registry_building_names`, mã căn ở `/lookup` qua `unit_code_hmac = hmacMa(unitNumber)` và `building_key`. `/:upi` với UPI không có trong bản chiếu → 404 `NOT_FOUND` (toà gộp ngoài lát, OOS-3). Khoá trả giữ đúng `BUILDING_KEY_NAMES`, `UNIT_KEY_NAMES`, `LOOKUP_KEY_NAMES`.
- `data-api/test/ban-chieu-db.ts`: `export async function dungDbBanChieu(bang: readonly string[]): Promise<{ url: string; khoa: string; don: () => Promise<void> }>` — trên DB lượt: đặt `onehub.danh_ba_khoa` (session + `ALTER DATABASE`), tạo lược đồ `dn4_<pid>` gồm BẢNG chép từ view/bảng public theo danh sách (chỉ cột route đọc, bỏ cột geometry), trả URL có `options=-c search_path=dn4_<pid>`.

- [ ] **Step 1: Test đỏ `properties-ban-chieu.test.ts`** (cấy dự án riêng như `properties.test.ts`, đặt `DATABASE_URL` = url của `dungDbBanChieu` TRƯỚC khi import `src/db/client.js`):
  - `DN4-AC-5/goc-vang`: `to_regclass` của `buildings`, `units`, `registry_aliases`, `field_assertions`, `offer_building` là NULL trong lược đồ thử.
  - `DN4-AC-5/bon-duong`: bốn đường 200, khoá đúng ba danh sách hợp đồng.
  - `DN4-AC-5/thieu-bang`: lần lượt xoá từng bảng trong `BANG_PROPERTIES` (năm bảng chiếu) → 503 `DIRECTORY_UNAVAILABLE` (năm ca).
  - `DN4-AC-7/ma-nguon`: `project`, `building`, `unitNumber` trùng mã cấy → 400 `SOURCE_CODE_NOT_ACCEPTED`; mã chữ thường + khoảng trắng hai đầu → vẫn 400; tên thường → không 400.
  - `DN4-AC-7/lookup`: `/lookup` theo phần số căn → đúng căn; theo tên phụ của toà → đúng căn.
  - `DN4-AC-7/khong-chu-ro`: `JSON.stringify` mọi dòng của năm bảng thử không chứa chuỗi mã cấy.
  - `DN4-AC-9/so-tin`: `activeListingCount` = số tính từ `offer_building` trên fixture; tin không active và tin gắn mức dự án không đếm.
  - `DN4-AC-5/khoa-vang`: xoá env `DANH_BA_HMAC_KEY` → 503.
- [ ] **Step 2:** `config:executors.test.dn4_api` → FAIL.
- [ ] **Step 3:** Đổi `properties.ts`, sửa phần dựng hai test PB6.
- [ ] **Step 4:** `dn4_api` → PASS (gồm `properties.test.ts`, `dong-ba-route.test.ts` không đổi khẳng định); `cd data-api && npm run typecheck` → 0 lỗi.
- [ ] **Step 5:** Commit `feat(data-api): DN4 danh bạ lên cloud — /v1/properties đọc bản chiếu (danh-ba-len-cloud)`.

### Task 5: `/v1/projects`

`independent: false` (dùng hàm xuất từ `properties.ts` của Task 4) · phục vụ E15, E16

**Files:** Create `data-api/src/contract/project.ts`, `data-api/src/routes/projects.ts`, `data-api/test/projects.test.ts` · Modify `data-api/src/app.ts` (`app.route("/v1/projects", projectsRoute)` cạnh `/v1/properties`), `data-api/src/contract/route-layers.ts` (`"GET /v1/projects": "L0"`, `"GET /v1/projects/:id": "L0"`), `data-api/src/contract/openapi.ts` (hai đường + schema từ `PROJECT_KEYS`), `data-api/src/docs/tham-chieu.ts` (đoạn ô hồ sơ có thể null)

**Interfaces — Produces:**
- `PROJECT_KEYS` (thứ tự khoá trả, mỗi khoá có `type` + `why` như `BUILDING_KEYS`): `projectId` (number), `subdivisionName` (RESO SubdivisionName — tên dự án theo ADR-0013 §2), `slug`, `city` (tên phường), `buildingCount`, `subzoneCount`, `builderName` (RESO BuilderName ← `investor`), `legalStatus`, `projectScale`, `developmentStatus`, `salesStatus`, `builderPriceMinVnd`, `builderPriceMaxVnd`, `builderPriceAsOf`, `inventoryTotal`, `inventoryAvailable`, `inventoryAsOf`. Tra DD 2.1 lúc viết (ADR-0011); khoá không có trong DD ghi `why` nói rõ là đặc trưng VN.
- `BANG_PROJECTS = ["registry_buildings","registry_code_hashes","asset_nodes","areas","project_public_profiles"]`.
- Tập dự án = nút `project` có dòng `project_public_profiles` HOẶC `toaCuaDuAn(id).length > 0`; nhớ 10 phút.
- `GET /v1/projects?q=&limit=&offset=`: `q` gập bằng `gapChu`, khớp chuỗi con trên tên và `aliases`; `limit` 1–100 (mặc định 50); trả `{ data, meta: { total, limit, offset } }`, xếp theo `subdivisionName`. `GET /v1/projects/:id`: id chữ số; ngoài tập → 404 `NOT_FOUND`. `q` hay `:id` trùng mã nguồn (`laMaNguon`) → 400 `SOURCE_CODE_NOT_ACCEPTED`. Thiếu bảng → 503 `DIRECTORY_UNAVAILABLE`.
- `buildingCount` = `toaCuaDuAn(id).length` (cùng hàm `/v1/properties` dùng). `city`: hồ sơ có `ward_area_id` → tên phường đó; không thì `area_ids` của nút có đúng một phường. Không trả `aliases`, `meta`, `eligibility_basis`, nguồn.

- [ ] **Step 1: Test đỏ `projects.test.ts`** (dùng `dungDbBanChieu(BANG_PROJECTS ∪ BANG_PROPERTIES)`, cấy ba dự án: A có hồ sơ + toà gắn thẳng, B chỉ có toà dưới phân khu, C chỉ có hồ sơ, D không hồ sơ không toà):
  - `DN4-AC-11/tim`: `q` bỏ dấu, hoa thường ra A; `q` = bí danh ra A; phân trang `limit=1&offset=1` đúng `meta.total`.
  - `DN4-AC-11/mot`: `/v1/projects/<A>` có `builderName`; `/<B>` các khoá hồ sơ null, `buildingCount` > 0; `/<D>` → 404.
  - `DN4-AC-11/khong-lo`: `JSON.stringify` mọi trả lời không có khoá `aliases`, `meta`, `nguon`, `eligibility_basis`; khoá đúng `PROJECT_KEYS`.
  - `DN4-AC-11/ma-nguon`: `q` = mã cấy → 400.
  - `DN4-AC-12/khop`: mọi dự án của `/v1/projects` (trang qua hết): `buildingCount` = `meta.total` của `/v1/properties?project=<id>`; mọi dự án có toà trong `registry_buildings` đều có mặt.
  - `DN4-AC-12/cay-toa`: thêm một toà dưới phân khu của A → `buildingCount` và `meta.total` cùng tăng 1 (sau `xoaBoNhoProperty()`).
- [ ] **Step 2:** `config:executors.test.dn4_du_an` → FAIL.
- [ ] **Step 3:** Viết contract, route, nối app, route-layers, openapi, tham chiếu.
- [ ] **Step 4:** `dn4_du_an` → PASS; `npm run typecheck`, `test/openapi-tai-lieu.test.ts`, `test/bang-duong-lop.test.ts`, `test/docs-tham-chieu.test.ts` → PASS.
- [ ] **Step 5:** Commit `feat(data-api): DN4 danh bạ lên cloud — /v1/projects tìm dự án (danh-ba-len-cloud)`.

### Task 6: so route mới với route PB6 cũ trên dữ liệu thật

`independent: true` sau Task 4 · phục vụ E11 · chạy trên M5 (bản chép DB máy thu)

**Files:** Create `pipeline/scripts/so-route-danh-ba.mjs`; thêm nhánh `dung` vào `pipeline/scripts/danh-ba-cloud-db.sh`

**Interfaces:** `danh-ba-cloud-db.sh dung` = `db-thu.sh oneinvest_suite_dn4d --chay` + đặt khoá thử ở cả GUC và env + `git archive origin/main data-api` vào thư mục tạm (dùng chung `node_modules` của `data-api/`) + `node --import tsx pipeline/scripts/so-route-danh-ba.mjs --cu <thư mục tạm> --moi data-api`. Script: mẫu 50 toà, 200 căn (`ORDER BY md5(key)`), gọi `app.request()` của hai bản cho `?project=`, `/<UPI>`, `/<UPI>/units/<unitKey>`, `/lookup`; so từng khoá. Lệch được phép: `complexName`, `subdivisionName`, `projectId`, `city` ở toà có `v_toa_nut_vung.region_node_id <> region_node_id_goc`; toà L4: bản mới 404. Lệch khác: in `<đường> <khoá>` (không giá trị), exit 1. In số mẫu, số lệch được phép, số lệch chặn.

- [ ] **Step 1:** Viết script; chạy với `--cay-lech` (một khoá bị sửa trong kết quả mới) → exit 1 nêu đúng khoá.
- [ ] **Step 2:** Chạy `config:executors.test.dn4_dung` trên M5 → exit 0, 50 toà, ≥ 200 căn.
- [ ] **Step 3:** Commit `test(pipeline): DN4 danh bạ lên cloud — so route mới với route cũ trên dữ liệu thật (danh-ba-len-cloud)`.

### Task 7: lệnh đo và hồ sơ áp

`independent: false` (cần 3, 4, 5) · phục vụ E12, E13

**Files:** Create `pipeline/scripts/do-danh-ba-cloud.mjs`, `pipeline/scripts/do-danh-ba-cloud.test.mjs`, `_acceptance/danh-ba-len-cloud/ap.md`

**Interfaces:** `node pipeline/scripts/do-danh-ba-cloud.mjs --base <url> [--key-env VNRE_KHOA_DO] [--mau-du-an <tên>] [--mau-can <dự án>|<toà>|<mã căn>]` — gọi bốn đường (`/v1/projects?q=`, `/v1/properties?project=`, `/v1/properties/<UPI đầu>`, `/v1/properties/lookup`), in mỗi dòng `<đường> <HTTP> <meta.total>` và tổng số dự án, toà, căn; exit 1 khi có 503 (in `DIRECTORY_UNAVAILABLE`) hoặc tra căn mẫu rỗng. Không in khoá API.

- [ ] **Step 1: Test đỏ** `do-danh-ba-cloud.test.mjs`: chạy với data-api máy thu dựng trong test (fixture Task 4) → exit 0, có bốn dòng 200; với app không có bảng chiếu → exit 1, stdout chứa `DIRECTORY_UNAVAILABLE`.
- [ ] **Step 2:** `config:executors.test.dn4_do` → FAIL; viết script; → PASS.
- [ ] **Step 3: Viết `ap.md`** — mỗi việc một mục, đủ năm thứ (lệnh áp · số chạy thử · sao lưu trước · cách lùi · lệnh kiểm sau):
  1. Áp migration 173 lên DB máy thu + đặt `onehub.danh_ba_khoa` (sinh khoá trên máy thu, cất ở `.env` máy thu; lùi: `CREATE OR REPLACE VIEW registry_buildings` bản 148, `DROP VIEW` bốn view mới).
  2. DDL + grant cloud (lùi: `DROP TABLE` đúng bốn bảng tệp DDL tạo).
  3. Đặt `DANH_BA_HMAC_KEY` trên project Vercel của data-api.
  4. Lượt sync thật đầu (số chạy thử = số đếm Task 1 bước 5).
  5. Deploy data-api; lệnh kiểm sau = `do-danh-ba-cloud.mjs --base https://vnre.io` (503 → 200, 564 dự án, 913 toà, tra căn mẫu ra 1).
- [ ] **Step 4:** Commit `docs(acceptance): DN4 danh bạ lên cloud — lệnh đo và hồ sơ áp (danh-ba-len-cloud)`.
