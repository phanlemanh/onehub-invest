# PB37 đổi không gian tên mã nhà — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mã nhà (`buildings.upi`, `universalPropertyId` của data-api) đổi từ `urn:onehub:upi:1:VN:…` sang `urn:vnre:upi:1:VN:…` ở bộ đúc, ràng buộc DB, dữ liệu (qua migration 172), data-api, test và tài liệu, kèm script chạy thử/lùi và hồ sơ áp năm thứ.

**Architecture:** Một hằng `KHONG_GIAN_UPI` trong bộ đúc; một migration 172 tự gói một giao dịch (BEGIN … COMMIT), tạm tắt đúng hai trigger chỉ-thêm, đổi tiền tố tại chỗ ở ba bảng, dựng lại hai CHECK, tự kiểm rồi bật lại trigger. Một thư viện quét dùng chung (`pipeline/lib/quet-tien-to-upi.mjs`) cho test và script chạy thử. Cloud không DDL: lượt sync-cloud kế tiếp thay trọn hai bảng FILL.

**Tech Stack:** PostgreSQL/PostGIS (migration SQL, plpgsql), Node .mjs (`node --test`, `pg` mượn từ `app/`), data-api Hono + TypeScript (`node --import tsx --test`).

**Spec:** `docs/superpowers/specs/2026-12-14-data-api-doi-khong-gian-ma-nha-design.md` · hợp đồng `_acceptance/data-api-doi-khong-gian-ma-nha/contract.md` (approved 14/12) · `evals.yaml` E1–E8.

## Global Constraints

- Khuôn mới: `urn:vnre:upi:1:VN:<ISO 3166-2 tỉnh>:bld_<26 Crockford ULID>`; regex CHECK: `^urn:vnre:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$`; khớp khoá: `upi = 'urn:vnre:upi:1:VN:' || iso_region || ':' || building_key`.
- Số migration **172** (giám sát cấp, sổ `SO-MIGRATION.md`); tên tệp `db/migrations/172_doi_khong_gian_upi.sql`. Không sửa migration đã commit (082, 088), không sửa `_acceptance/nap-s16-vao-danh-ba/lui/lui-088.sql`.
- Trigger được tắt: đúng `buildings_chi_them_dong` và `field_assertions_guard`, `ALTER TABLE … DISABLE TRIGGER <tên>`, bật lại trước COMMIT. Không đụng `sale_offer_records_chieu_view_170` và ba trigger `history_*`.
- **Không tệp test/mã nào viết chuỗi tiền tố cũ trơn**: test cần chuỗi cũ thì ghép lúc chạy, vd `const CU = ["urn", "one" + "hub", "upi", ""].join(":")`. Chuỗi cũ trơn chỉ được có ở vùng lịch sử của Task 7 (gồm migration 172 và `lui.sql`). `data-api/**` không được chứa «onehub» ở đâu (test PB36).
- Chạm DB :5433 trên Mac mini chỉ khi giữ khoá s4; mặc định chấm test DB trên M5 (`soat-m5`). Lệnh phá chỉ trên DB tên `oneinvest_suite_*`.
- Tầng A không vào tệp nào commit: tên bảng/nguồn thật không in vào `probes/*`, `chay-thu.json`, `ap-may-thu.md`.
- Commit: `feat|test|docs(<scope>): PB37 đổi không gian tên mã nhà — <phần> (data-api-doi-khong-gian-ma-nha)` + dòng `Co-Authored-By`.

## Review Focus

1. **Bộ chạy suite `pipeline_that` (DB chép từ máy thu, còn ở 171, CHECK cũ)**: ca nào chèn toà qua `upiToa` sẽ đỏ trước khi áp 172. Task 4 bước 1 liệt các ca ấy; ca nào chạm thì cho itest áp 172 vào DB lượt của nó trước khi chèn (cùng hàm `apMigration` của Task 3), không đổi bộ chạy.
2. **Lượt ghi đang chạy lúc áp** (nạp S03, ghép toà ghi phát biểu bằng UPI cũ): trigger INSERT `field_assertions_vat_the_082` từ chối. Hồ sơ áp (Task 6) ghi khung áp và điều kiện «bộ đúc mới đã trên main»; script chạy thử in thời gian giao dịch.
3. **Phát biểu đã rút** (`retracted_at` khác NULL): guard cấm mọi UPDATE dòng đã rút — migration phải đổi cả dòng này khi guard tắt. Itest Task 3 có một dòng rút bằng đường rút thật.
4. **`value_key` GENERATED**: tự sinh lại; itest đếm cả cột này.
5. **Migration chạy lần hai / trên DB trống (CI)**: 0 dòng đổi, DROP/ADD CHECK idempotent (`DROP CONSTRAINT IF EXISTS` + ADD), tự kiểm vẫn xanh. Itest Task 3 áp hai lần.

---

### Task 1: Bộ đúc ghép từ một hằng (AC-1 · E1) — independent

**Files:**
- Modify: `pipeline/lib/danh-ba-vat-the.mjs:26`
- Test: `pipeline/lib/danh-ba-vat-the.test.mjs` (thêm ca; sửa ca cũ mang chuỗi cũ)

**Interfaces:**
- Produces: `export const KHONG_GIAN_UPI = "urn:vnre:upi:"`; `upiToa(iso: string, khoaToa: string): string` = `` `${KHONG_GIAN_UPI}1:VN:${iso}:${khoaToa}` ``. Chỗ gọi `danh-ba-vat-the.mjs:147`, `lib/s09-dung.mjs:160,513`, `lib/s16-dung.mjs:225` giữ nguyên (đã đi qua `upiToa`).

- [ ] **Step 1: Viết ca đỏ** `test("PB37-AC-1 bộ đúc mã nhà", …)`:
  - `upiToa("VN-HN","bld_01JD0000000000000000000001") === "urn:vnre:upi:1:VN:VN-HN:bld_01JD0000000000000000000001"`; `KHONG_GIAN_UPI === "urn:vnre:upi:"`.
  - Ma trận `["VN-HN","VN-SG","VN-66"] × khoá toà hợp lệ` khớp regex rút lúc chạy từ `db/migrations/172_*.sql` (tìm tệp theo `/^172_.*\.sql$/`, bắt `buildings_upi_khuon CHECK (upi ~ '(.+?)')`); thiếu tệp 172 → ca đỏ «PB37 chưa có migration 172».
  - Quét `git ls-files pipeline/ '*.mjs'` trừ `*.test.mjs`, `*.itest.mjs`, `*fixture*`: không dòng nào chứa `"urn:vnre:upi:"` hay chuỗi cũ (ghép lúc chạy) ngoài `pipeline/lib/danh-ba-vat-the.mjs`; vi phạm → `«PB37 tiền tố chép tay: <tệp>:<dòng>»`.
  - Chiều đỏ trong ca: hàm `(i,k)=>CU+"1:VN:"+i+":"+k` qua cùng bộ kiểm → thông điệp `«PB37 bộ đúc sai tiền tố: <CU>»`; một `Map` tệp giả `pipeline/lib/tam.mjs` có chuỗi trơn → `«PB37 tiền tố chép tay: pipeline/lib/tam.mjs:1»`. Bộ kiểm viết thành hàm thuần nhận `Map<tệp, nội dung>` để hai chiều dùng chung.
- [ ] **Step 2:** `cd pipeline && node --test --test-concurrency=1 lib/danh-ba-vat-the.test.mjs` → FAIL (`upiToa` còn tiền tố cũ; chưa có 172 — ca regex đỏ tới Task 3).
- [ ] **Step 3:** thêm hằng, đổi `upiToa`; sửa ca cũ trong cùng tệp test sang khuôn mới.
- [ ] **Step 4:** chạy lại → PASS (ca regex PASS sau Task 3; ghi rõ khi commit Task 1 trước Task 3).
- [ ] **Step 5:** commit `feat(pipeline): PB37 … — bộ đúc một hằng`.

### Task 2: Thư viện quét tiền tố dùng chung — independent

**Files:**
- Create: `pipeline/lib/quet-tien-to-upi.mjs`, `pipeline/lib/quet-tien-to-upi.test.mjs` (hàm thuần sinh SQL)
- Modify: `_acceptance/data-api-doi-khong-gian-ma-nha/probes/dem-db-1412.md` (một dòng: câu quét nay sống ở tệp này)

**Interfaces:**
- Produces:
  - `cotCanQuet(client): Promise<{schema,bang,cot,kieu}[]>` — mọi cột `text|character varying|jsonb|ARRAY` của bảng thường (`relkind 'r'`, cả partition) ngoài `pg_catalog`, `information_schema`, `pg_toast`; bỏ `stg_calendar` (mảng `BO_QUA = [{bang:"stg_calendar", ly_do:"11,3 triệu dòng, không cột UPI — probe 14/12"}]`).
  - `quetMoiCot(client, mau: string): Promise<{bang:string,cot:string,so:number}[]>` — chỉ trả ô `so > 0`; điều kiện `"<cot>"::text LIKE $1`.
  - `demSoDong(client): Promise<Record<string, number>>` — `count(*)` mọi bảng thường (kể cả `history_*`), khoá `schema.bang`.
  - `demBonCot(client, mau): Promise<{buildings_upi,fa_value,fa_value_key,sor_provenance}>` và `demView(client): Promise<{offer_building,offer_registry_link,registry_buildings}>`.
  - `bamDongDoi(client): Promise<{buildings,field_assertions,sale_offer_records}>` — sha256 hex của các cặp `(id, giá trị)` sắp theo id: `buildings(building_key, upi)`, `field_assertions(id, value) WHERE field='universal_property_id'`, `sale_offer_records(id, field_provenance::text) WHERE field_provenance::text LIKE '%:upi:1:VN:%'`.
- [ ] **Step 1:** test thuần `quet-tien-to-upi.test.mjs`: hàm `cauDem(schema,bang,cot)` trích tên bằng `format`-kiểu `"…"` (tên có hoa, có dấu ngoặc kép bị nhân đôi); `BO_QUA` mỗi mục có `ly_do`.
- [ ] **Step 2:** FAIL → **Step 3:** viết thư viện (đọc schema bằng `pg_class`/`pg_attribute`, không chép danh sách bảng) → **Step 4:** PASS → **Step 5:** commit `feat(pipeline): PB37 … — thư viện quét`.

### Task 3: Migration 172 + itest (AC-2, AC-3 · E2, E3) — phụ thuộc Task 2

**Files:**
- Create: `db/migrations/172_doi_khong_gian_upi.sql`, `pipeline/tests/doi-khong-gian-upi.itest.mjs`
- Đọc (không sửa): `db/migrations/045_*.sql:70-119` (guard), `082_*.sql:55-100` (chỉ-thêm), `088_*.sql:54-70`, `scripts/ci-db-init.mjs` (`--migrations`, `tachCau`)

**Interfaces:**
- Consumes: `quetMoiCot`, `demSoDong`, `demBonCot`, `demView` (Task 2).
- Produces: tệp 172 (Task 5 đọc chuỗi CHECK; Task 6 chạy nó trên bản chép); trong itest `export async function dungDbDen(soMig: number): Promise<{url, xoa()}>` và `apMigration(url, tep)` (Task 4 dùng lại nếu Review Focus 1 chạm).

Nội dung tệp 172, theo thứ tự, trong `BEGIN; … COMMIT;` tường minh (psql áp từng câu; lỗi giữa chừng làm cả giao dịch lùi):
1. `ALTER TABLE buildings DROP CONSTRAINT IF EXISTS buildings_upi_khuon, DROP CONSTRAINT IF EXISTS buildings_upi_khop_khoa;`
2. `ALTER TABLE buildings DISABLE TRIGGER buildings_chi_them_dong; ALTER TABLE field_assertions DISABLE TRIGGER field_assertions_guard;`
3. `UPDATE buildings SET upi = 'urn:vnre:upi:' || substr(upi, 16) WHERE upi LIKE 'urn:onehub:upi:%';` (16 = độ dài tiền tố cũ + 1)
4. `UPDATE field_assertions SET value = 'urn:vnre:upi:' || substr(value, 16) WHERE field = 'universal_property_id' AND value LIKE 'urn:onehub:upi:%';`
5. `UPDATE sale_offer_records SET field_provenance = replace(field_provenance::text, 'urn:onehub:upi:', 'urn:vnre:upi:')::jsonb WHERE field_provenance::text LIKE '%urn:onehub:upi:%';`
6. `ALTER TABLE … ENABLE TRIGGER …` (hai trigger).
7. ADD hai CHECK khuôn mới (Global Constraints).
8. `DO $$ … $$`: đếm bốn cột; > 0 → `RAISE EXCEPTION 'PB37 còn tiền tố cũ: %', '<bảng>.<cột>'`; trigger nào `tgenabled <> 'O'` → `RAISE … 'PB37 rào chỉ-thêm tắt sau migration: %'`.
Đầu tệp: header theo `/new-migration` (mục đích, PB37, lệnh lùi trỏ `_acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql`, «tiền lệ tắt trigger — giới hạn đúng hai tên»).

- [ ] **Step 1: Viết itest** (ba ca, `node:test`, mỗi ca DB riêng `pb37_<pid>_<n>` tạo trên server của `DATABASE_URL` bằng `CREATE DATABASE`, dựng bằng `ci-db-init.mjs --migrations <thư mục tạm symlink các tệp có số < M>`; `M` đọc từ tên tệp `/^(\d+)_doi_khong_gian_upi\.sql$/`; DB bị DROP trong `after`):
  - «PB37-AC-2 DB chỉ nhận khuôn mới»: dựng tới M (gồm M). Bốn dòng ma trận như E2 `expected` (thông điệp lỗi chứa `buildings_upi_khuon` / `buildings_upi_khop_khoa` / «chỉ thêm»; đối chứng dương `UPDATE buildings SET status`); `pg_trigger.tgenabled = 'O'` cho hai trigger. Chiều đỏ: chép 172 bỏ hai câu ENABLE vào thư mục tạm, áp → DO cuối RAISE «PB37 rào chỉ-thêm tắt sau migration: buildings_chi_them_dong».
  - «PB37-AC-3 migration đổi trọn dữ liệu»: dựng tới M-1; fixture qua đường ghi thật: toà chèn với `CU + "1:VN:VN-HN:" + khoá` (hằng ghép lúc chạy, ghi chú «bản cũ của upiToa»), phát biểu `universal_property_id` chèn qua INSERT thường (trigger 082 đòi khớp toà), một phát biểu rút bằng `UPDATE … SET retracted_at = now(), retraction_reason = …` (đường rút của guard), một `sale_offer_records` S03 có `field_provenance.universal_property_id.goi_y` hai phần tử mang mã cũ. Chụp `demSoDong`, `demView`, số dòng rút, cặp (id, giá trị) trước; áp M; assert: `demBonCot(CU+'%')` toàn 0; `quetMoiCot(CU+'%')` rỗng; `demSoDong`/`demView`/số rút bằng trước; mỗi cặp mới = `replace(cũ, CU, "urn:vnre:upi:")`; áp M lần hai → `demSoDong` và băm không đổi.
  - Chiều đỏ AC-3: (a) chép 172 bỏ câu UPDATE `sale_offer_records` → áp báo «PB37 còn tiền tố cũ: sale_offer_records.field_provenance» và `pg_constraint` còn CHECK cũ (khuôn `urn:onehub`); (b) sau áp M, cấy một dòng mã cũ vào một cột text của bảng ngoài bốn cột (vd `registry_aliases.value`) → `quetMoiCot` trả đúng `«<bảng>.<cột>»`, ca đỏ in «PB37 còn tiền tố cũ: <bảng>.<cột>».
- [ ] **Step 2:** chạy trên M5 hoặc khi giữ s4: `bash db/db-thu.sh oneinvest_suite_pb37 --chay node --test --test-concurrency=1 pipeline/tests/doi-khong-gian-upi.itest.mjs` → FAIL (chưa có 172).
- [ ] **Step 3:** viết `172_doi_khong_gian_upi.sql` như trên.
- [ ] **Step 4:** chạy lại → PASS ba ca; chạy lại E1 (ca regex giờ xanh).
- [ ] **Step 5:** commit `feat(db): PB37 … — migration 172`.

### Task 4: Test, fixture pipeline/app/agent sang khuôn mới — phụ thuộc Task 1, 3

**Files (danh sách từ `git grep -l` 14/12):** pipeline/scripts: `bi-danh-viet-tat-phan-khu.itest.mjs`, `danh-ba-s09-can.itest.mjs`, `danh-ba-s09-toa.itest.mjs`, `danh-ba-s09.itest.mjs`, `danh-ba-s16-cau-truc.itest.mjs`, `danh-ba-s16.itest.mjs`, `danh-ba-vat-the.itest.mjs`, `gia-tot-toa-fixture.itest.mjs`, `kho-thuoc-tinh-du-an.test.mjs`, `phan-khu-s16-ma-can.itest.mjs`, `phan-khu-s16-noi.itest.mjs`, `s16-fixture.mjs` · pipeline/tests: `dien-tich-suy-ra-so.itest.mjs`, `dien-tich-suy-ra.itest.mjs`, `gan-tin-len-cloud.itest.mjs`, `ghep-tin-danh-muc-117.itest.mjs`, `muc-gan.itest.mjs`, `offer-area-band-sync.itest.mjs`, `offer-area-band.itest.mjs`, `offer-unit-gom-fixture.mjs`, `thuoc-tinh-can-s16-rut.itest.mjs`, `thuoc-tinh-can-s16.itest.mjs`, `toa-quy-uoc-nhom-fixture.mjs`, `toa-quy-uoc-nhom.test.mjs`, `trang-du-an.itest.mjs` · app/tests: `danh-ba-ops-dot1.test.tsx`, `registry-chi-doc.test.tsx`, `registry-toa-hieu-luc.test.tsx`, `thuoc-tinh-can-rut.test.tsx`, `thuoc-tinh-can.test.tsx` · agent/tests: `ghi-tam.test.ts`.

- [ ] **Step 1:** liệt ca của `executors.suite.pipeline_that` (config) có chèn `buildings` — ghi danh sách vào commit message; ca nào chạm thì gọi `apMigration` của Task 3 lên DB lượt trước khi chèn (Review Focus 1).
- [ ] **Step 2:** thay chuỗi trơn: fixture dùng `upiToa(...)` khi tệp đã import bộ đúc; còn lại thay chữ `urn:onehub:upi:` → `urn:vnre:upi:` (`sed` theo danh sách trên, không theo glob).
- [ ] **Step 3:** kiểm: `git grep -n "urn:onehub:upi" -- pipeline app agent` → chỉ còn 0 dòng; `cd app && npx tsc --noEmit`; `cd agent && npx tsc --noEmit && npx node --test tests/ghi-tam.test.ts` (lệnh theo `agent/package.json`); app tests đã chạm chạy đích danh (thuần, không DB); itest pipeline đã chạm chạy trên M5 qua `soat-m5` cùng Task 7.
- [ ] **Step 4:** commit `test: PB37 … — fixture khuôn mới`.

### Task 5: data-api — lược đồ, seed, README, test (AC-4, AC-5 · E4, E5) — phụ thuộc Task 3

**Files:**
- Modify: `data-api/db/schema.sql:548-549`, `data-api/seed.sql:173,194`, `data-api/README.md:154`, `data-api/test/properties.test.ts:34`, `data-api/test/ten-vnre.test.ts:39-45,192`
- Create: `data-api/test/khong-gian-upi.test.ts`

**Interfaces:**
- Consumes: chuỗi hai CHECK trong tệp 172 (đọc lúc chạy, đường `../db/migrations/` từ gốc kho).

- [ ] **Step 1: Viết `khong-gian-upi.test.ts`**, `test("PB37-AC-4 /v1/properties trả khuôn mới", …)` theo khung DB của `properties.test.ts`: gom mọi `universalPropertyId` (mọi trang list, chi tiết `/:upi`, `/:upi/units/:unitKey`) và `mergedInto` của một toà gộp (seed có, không thì test chèn một toà `status merged`) → khớp `RE_MOI = /^urn:vnre:upi:1:VN:VN-[0-9A-Z]{2}:bld_[0-9A-HJKMNP-TV-Z]{26}$/`; `GET /v1/properties/${encodeURIComponent(CU + "1:VN:VN-HN:bld_01JD0000000000000000000001")}` → 404, `body.error.code` bằng mã của một mã lạ `urn:vnre:upi:1:VN:VN-HN:bld_ZZZZ…` (cùng route); README có dòng `urn:vnre:upi:1:VN:<ISO 3166-2>:<buildingKey>`; chuỗi CHECK `buildings_upi_khuon` và `buildings_upi_khop_khoa` của `schema.sql` bằng của tệp 172 (rút bằng cùng regex). Chiều đỏ: trong giao dịch test `ALTER TABLE buildings DROP CONSTRAINT buildings_upi_khuon, DROP CONSTRAINT buildings_upi_khop_khoa`, tắt trigger chỉ-thêm nếu schema data-api có, chèn một toà mã cũ, gọi list → bộ quét đỏ «PB37 mã cũ trong /v1/properties: <đường>», rồi ROLLBACK. `CU` ghép lúc chạy, không chữ «onehub» trơn (PB36).
- [ ] **Step 2:** `bash db/db-thu.sh oneinvest_suite_pb37api --chay sh -c 'cd data-api && node --import tsx --test --test-reporter=spec --test-concurrency=1 test/properties.test.ts test/khong-gian-upi.test.ts'` → FAIL.
- [ ] **Step 3:** sửa schema.sql (hai CHECK chép đúng chữ của 172), seed.sql, README, `properties.test.ts:34`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5 (AC-5):** `ten-vnre.test.ts`: bỏ mục miễn mã nhà khỏi `DANH_SACH_MIEN`; thêm assert `!DANH_SACH_MIEN.some(m => m.chuoi === "urn:" + TEN_CU_CHU + ":upi:")`; viết lại dòng 192: `red(new Map([["data-api/tam.sql", `-- urn:${TEN_CU_CHU}:upi:1:VN:`]]), "PB36 tên cũ: data-api/tam.sql:1", "mã nhà cũ không còn miễn")`. Chạy `config:executors.test.pb36_ten` → PASS; `cd data-api && npm run typecheck`.
- [ ] **Step 6:** commit `feat(data-api): PB37 … — khuôn mới, gỡ miễn PB36`.

### Task 6: Tệp lùi, script chạy thử, hồ sơ áp (AC-7, AC-8 · E7, E8) — phụ thuộc Task 2, 3

**Files:**
- Create: `_acceptance/data-api-doi-khong-gian-ma-nha/lui/lui.sql`, `pipeline/scripts/doi-khong-gian-upi-thu.mjs`, `_acceptance/data-api-doi-khong-gian-ma-nha/ap-may-thu.md`
- Sinh khi chạy: `_acceptance/data-api-doi-khong-gian-ma-nha/probes/chay-thu.json`

**Interfaces:**
- Consumes: thư viện Task 2; tệp 172.
- `lui.sql`: `BEGIN;` DROP hai CHECK mới · DISABLE hai trigger · ba UPDATE đảo (`'urn:onehub:upi:' || substr(x, 14)` cho buildings, field_assertions; `replace(…,'urn:vnre:upi:','urn:onehub:upi:')` cho field_provenance) · ENABLE · ADD hai CHECK cũ đúng chữ của 088 (`^urn:onehub:upi:1:VN:VN-[0-9A-Z]{2}:bld_…$`) và 082 (`khop_khoa`) · DO tự kiểm 0 dòng `urn:vnre:upi:%` · `COMMIT;`
- Script, cờ: `--ban-chep-m5` (chạy thật), `--soat-ho-so` (chỉ so json ↔ bảng trong hồ sơ, không DB), `--pha-lui` (dùng bản lui chép tạm bỏ câu UPDATE field_provenance).
  - Rào máy: đọc `~/.config/onehub/hai-may.env`; `VAI` khác `may-phat-trien`, hay `DATABASE_URL` trỏ DB `oneinvest` → exit 2 «PB37 chạy thử: DATABASE_URL trỏ DB máy thu». Không ghi tên máy hay địa chỉ vào kho.
  - Chạy thật: tự gọi lại chính nó dưới `bash db/db-thu.sh oneinvest_suite_pb37thu_<pid> --chay node <script> --trong-db` (db-thu chép bản chép DB máy thu của M5, xoá khi dừng). Trong DB tạm: đếm trước (`demBonCot`, `demView`, `demSoDong`, `bamDongDoi`) → áp 172 bằng `psql -v ON_ERROR_STOP=1 -f` (đo giây) → đếm sau + `quetMoiCot` → áp `lui.sql` → `bamDongDoi` + kiểm CHECK cũ trong `pg_constraint`.
  - Thoát 1 khi: sau áp còn tiền tố cũ; số dòng/view lệch; băm sau lùi lệch → «PB37 lùi lệch băm: <bảng>.<cột>».
  - Ghi `chay-thu.json` `{ sha, luc, may: "M5", truoc, sau, sau_lui, giay_giao_dich, quet_sau: [] }` (giờ, sha lấy từ máy lúc chạy) và viết bảng markdown giữa `<!-- PB37-SO-CHAY-THU -->` và `<!-- /PB37-SO-CHAY-THU -->` trong `ap-may-thu.md`. `--soat-ho-so`: dựng lại bảng từ json, lệch ô nào → exit 1 «PB37 hồ sơ áp lệch số chạy thử: <ô>».
- `ap-may-thu.md`: năm mục theo spec «Hồ sơ áp» + dòng «áp từ main sau gộp, ngoài khung chạy đêm» + «lượt sync định kỳ kế tiếp tự mang giá trị mới lên cloud — lời áp máy thu cũng là lời ghi cloud, cần lời riêng của Mạnh» + lùi cloud = lùi máy thu rồi một lượt sync + lệnh kiểm sau cloud (đếm `LIKE 'urn:onehub:upi:%'` và số dòng hai bảng `registry_buildings`, `offer_registry_link`, lệnh đọc qua Management API như các hồ sơ trước). Sao lưu: `pg_dump -t buildings` + `\copy` hai tập dòng đổi ra `~/.local/share/onehub/sao-luu/pb37-<ngày>/`, `shasum -a 256` từng tệp.

- [ ] **Step 1:** viết `lui.sql` và script; test thuần cho phần dựng bảng/so json (`pipeline/scripts/doi-khong-gian-upi-thu.test.mjs`: json mẫu → bảng; sửa một ô → thông điệp lệch).
- [ ] **Step 2:** chạy test thuần → FAIL → viết → PASS.
- [ ] **Step 3:** trên M5 (qua `soat-m5` hoặc khoá quản trị theo `CLAUDE.local.md`, cùng hai điều kiện tải): `node pipeline/scripts/doi-khong-gian-upi-thu.mjs --ban-chep-m5` → exit 0, json + bảng sinh; rồi `--pha-lui` → exit 1 đúng thông điệp; rồi `--soat-ho-so` → exit 0. Đưa json về nhánh (commit).
- [ ] **Step 4:** viết phần chữ của `ap-may-thu.md` quanh bảng.
- [ ] **Step 5:** commit `feat(pipeline): PB37 … — chạy thử, lùi, hồ sơ áp`.

### Task 7: Tài liệu hiện hành + rào kho (AC-6 · E6) — sau cùng

**Files:**
- Modify: `docs/adr/0013-kien-truc-du-lieu-tin-can-reso.md:71,132`, `docs/adr/0016-danh-ba-vat-the-va-nguoi.md` (§4: một dòng «Sửa đổi 14/12/2026 (PB37): không gian tên `urn:vnre:upi:`»), `docs/architecture/reso-khung-phan-loai.md`, `docs/architecture/mo-hinh-pipeline-mot-can-nha.md:145`, `CONTEXT.md:1057`, `docs/ROADMAP.md:161,473` (§2 as-built) + §4 trạng thái PB37
- Create: `pipeline/tests/khong-gian-upi-rao.test.mjs`

**Interfaces:** `export const VUNG_LICH_SU: {glob: string, ly_do: string}[]`; `export function soatRao(tep: Map<string,string>, vung = VUNG_LICH_SU): string[]` (mảng thông điệp lỗi).

- [ ] **Step 1: Viết test rào** `test("PB37-AC-6 rào kho", …)`: danh sách tệp từ `git ls-files -z` (đọc nội dung, bỏ tệp nhị phân); mẫu `new RegExp(["urn","one"+"hub","upi"].join(":"))`. `VUNG_LICH_SU`:
  - `db/migrations/082_danh_ba_vat_the.sql`, `db/migrations/088_iso_tinh.sql` — migration đã commit (luật 2);
  - `db/migrations/172_doi_khong_gian_upi.sql` — migration đổi đọc tiền tố cũ để thay;
  - `_acceptance/**` — hồ sơ nghiệm thu là vật lịch sử, gồm hồ sơ PB37 và `lui.sql`;
  - `docs/superpowers/**`, `docs/research/**` — spec, kế hoạch, nghiên cứu cũ;
  - `docs/plan/lo-trinh.json`, `docs/plan/pham-vi-cong-nha-phat-trien-1212.md`, `LO-TRINH.html`, `PRODUCT-MAP.md` — câu giao của hàng PB36/PB37 nêu tên chuỗi cũ; hai tệp sau máy sinh từ lộ trình (mục ngoài danh sách nêu trong hợp đồng — dòng sổ S2).
  Luật: dòng khớp ngoài vùng → «PB37 mã cũ ngoài vùng lịch sử: <tệp>:<dòng>»; mục không khớp tệp nào → «PB37 miễn thừa: <glob>»; mục là `**` hoặc khớp một đường bắt đầu `pipeline/`, `app/`, `agent/`, `data-api/`, `docs/adr/`, hay bằng `CONTEXT.md` → «PB37 vùng lịch sử phủ mã: <glob>». Chiều đỏ cùng ca: `Map` có `pipeline/tests/tam.mjs` mang mã cũ (ghép lúc chạy) → thông điệp ngoài vùng; vùng thêm `{glob:"pipeline/**"}` → «PB37 vùng lịch sử phủ mã: pipeline/**».
- [ ] **Step 2:** `node --test --test-concurrency=1 pipeline/tests/khong-gian-upi-rao.test.mjs` → FAIL (tài liệu còn chuỗi cũ).
- [ ] **Step 3:** sửa tài liệu hiện hành; cập nhật ROADMAP §2 as-built + §4.
- [ ] **Step 4:** PASS; `node scripts/product-map.mjs --root .` (vẽ lại bản đồ, LO-TRINH).
- [ ] **Step 5:** commit `docs: PB37 … — tài liệu khuôn mới, rào kho`.
- [ ] **Step 6 (kết S3):** gọi `soat-m5 soat <sha40>` (hai điều kiện tải) cho năm job; đỏ do PB37 thì sửa trước S4. Hạ contract `status: implemented`.

## Thứ tự và song song

Task 1 ∥ Task 2 → Task 3 → (Task 4 ∥ Task 5 ∥ Task 6) → Task 7. Task 4–6 không chung tệp; Task 7 phải sau cùng vì rào kho đọc cả cây.
