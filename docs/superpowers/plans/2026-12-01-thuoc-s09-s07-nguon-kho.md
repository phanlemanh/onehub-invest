# NK5 thuoc-s09-s07-nguon-kho Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migration 149 sửa DỮ LIỆU sổ `source_registry`: S09 khai thêm `stg_s09_danh_ba`, `source_ids` của S07/S09/S16 cộng nguồn bộ thu thật ghi
(suy từ dữ liệu, không literal), S07 `draft` → `active` nhịp 48.

**Architecture:** Một tệp SQL idempotent, ba khối `DO` theo thứ tự S09 bảng → `source_ids` → S07; không đổi mã đo (`scripts/lib/freshness.mjs`,
`app/src/lib/freshness.ts`). Đo bằng ca «NK5-AC-n» trong `scripts/check-freshness.test.mjs` trên lược đồ tạm (seed → 122 → 140 nếu có → 149)
và một ca trên bản chép dữ liệu thật của DB lượt.

**Tech Stack:** PostgreSQL (plpgsql `DO`), Node `node:test`, `pg` mượn từ `app/`.

**Spec:** `docs/superpowers/specs/2026-12-01-thuoc-s09-s07-nguon-kho-design.md` · hợp đồng `_acceptance/thuoc-s09-s07-nguon-kho/contract.md`.

## Global Constraints

- Tệp `db/migrations/149_source_registry_khop_ban_thu.sql`; số 149 do GS cấp. Không sửa migration đã commit.
- Chuỗi trong nháy đơn chỉ được là: mã `S0x`/`S1x`, tên bảng `stg_*`, `source_registry`, `airbnb_snapshots`, `draft`, `active` (AC-4a).
- Không literal giá trị `source_ids`, `real_name` hay nguồn snapshot nào, kể cả trong chú thích (AC-4b, tầng A — AGENTS luật 6).
- `to_regclass('source_registry') IS NULL` → 149 không làm gì (nếp 047).
- Bảng đi qua `format('%I')` và `to_regclass`; bảng vắng bỏ qua.
- Thông điệp ca đỏ chỉ mang mã và số đếm, không giá trị id.
- Cổng chạy: `config:executors.test.nk_db` (`db/db-thu.sh oneinvest_suite_nk --chay` …). Không ghi DB máy thu.
- Phụ thuộc: HT48 (PR #642, migration 140 thêm `slo_hours`) gộp trước → rebase nhánh lên main trước Task 1; fixture áp 140 khi tệp có.

## Review Focus

- Nguồn có dòng ở bảng nạp của HAI mã → không cộng vào mã nào, một NOTICE chỉ nêu mã (Task 2).
- `stg_tables` của S09 đã có `stg_s09_danh_ba` (áp lần hai, hay ai đã sửa tay) → không lặp phần tử (Task 1).
- S07 đã `active` với nhịp khác hay `paused` có lý do → giữ nguyên (Task 1).
- Bảng trong `stg_tables` không tồn tại trên DB (CI dựng từ migration) → bỏ qua, không lỗi (Task 2).
- Snapshot có `source` NULL → không cộng NULL vào mảng (Task 2).

---

### Task 1: Migration 149 — S09 bảng và S07 trạng thái; ca AC-1, AC-6

**Files:**
- Create: `db/migrations/149_source_registry_khop_ban_thu.sql`
- Modify: `scripts/check-freshness.test.mjs` (khối mới «NK5» cuối tệp)
- independent: false · phục vụ E1, E6

**Interfaces:**
- Produces (test): `doc149(): string` (đọc tệp 149, đặt cạnh `doc122` trong test), `nk5Of(f, { truoc, sua, ban })` — như `nkOf` nhưng áp 122,
  140 (nếu `db/migrations/140_*.sql` có), rồi 149 khi `truoc !== true`; trả `{ CLI, app, so }` với `so` = dòng `source_registry` sau áp.
- Produces (SQL): khối `-- <<<S09-BANG` … `-- S09-BANG>>>`, `-- <<<S07` … `-- S07>>>` để test phá cắt thay đúng khối.

- [ ] **Step 1: Viết ca thất bại**
  - `NK5-AC-1 S09 stg_tables thêm stg_s09_danh_ba, áp lần hai không đổi ô nào, mã khác giữ nguyên`: sau 149 S09 `stg_tables` deepEqual
    `["stg_s09_item","stg_s09_danh_ba"]`; băm (`md5(string_agg(row::text, '|' ORDER BY code))`) sổ sau lần một = sau lần hai; mọi mã ≠ S07, S09, S16
    bằng trước áp từng cột.
  - `chiều đỏ NK5-AC-1`: bản chép 149 bỏ điều kiện `NOT ('stg_s09_danh_ba' = ANY(stg_tables))` → áp hai lần → ca gọi «lặp».
  - `NK5-AC-6 S07 paused hay active giữ nguyên trạng thái, lý do, nhịp`: hai ô viết trước — (`paused`, lý do `"x"`, nhịp null) và (`active`,
    nhịp 72) — sau 149 bằng trước.
  - `NK5-AC-6 lược đồ không có source_registry: 149 không lỗi, không tạo bảng`: lược đồ rỗng, áp 149, `count(*)` bảng trong lược đồ = 0.
- [ ] **Step 2: Chạy** `bash db/db-thu.sh oneinvest_suite_nk --chay node --test --test-name-pattern 'NK5-AC-(1|6)' scripts/check-freshness.test.mjs` → FAIL (tệp 149 vắng).
- [ ] **Step 3: Viết 149** — khung `DO $$ BEGIN IF to_regclass('source_registry') IS NULL THEN RETURN; END IF; … END $$;`. S09: `UPDATE … SET
  stg_tables = stg_tables || 'stg_s09_danh_ba' WHERE code = 'S09' AND NOT ('stg_s09_danh_ba' = ANY(stg_tables))`. S07: `UPDATE … SET status =
  'active', cadence_hours = 48 WHERE code = 'S07' AND status = 'draft'`.
- [ ] **Step 4: Chạy lại** lệnh Step 2 → PASS cả bốn ca.
- [ ] **Step 5: Commit** `feat(db): 149 sổ nguồn S09 bảng danh bạ, S07 đang thu nhịp 48 (NK5)`.

### Task 2: Khối `source_ids` suy từ bản thu; ca AC-3, AC-4

**Files:**
- Modify: `db/migrations/149_source_registry_khop_ban_thu.sql` (khối `-- <<<SOURCE-IDS` … `-- SOURCE-IDS>>>` giữa S09 và S07)
- Modify: `scripts/check-freshness.test.mjs`
- independent: false · phục vụ E3, E4

**Interfaces:**
- Consumes: `doc149`, `nk5Of` (Task 1).
- Produces: `seed` nhận thêm `stgRows.stg_s09_danh_ba` (cột NOT NULL: snapshot_id, dong, kind, source_id, payload, meta) và
  `stgRows.stg_s07_project_card` (snapshot_id, pj_id, captured_at, path).

- [ ] **Step 1: Viết ca thất bại**
  - `NK5-AC-3 source_ids cộng nguồn bản thu của chính bảng nạp, giữ id cũ, không lặp, mã khác không đổi`: fixture có S09 nguồn
    `canary-s09-danh` ở `stg_s09_danh_ba`, S16 nguồn `canary-s16-thu-khac` ở `stg_s16_can_chi_tiet`, S07 nguồn `canary-s07` ở
    `stg_s07_project_card`, bẫy S16 ở `stg_s08_inventory`, một snapshot `source` NULL. Mong viết trước: S09 = id cũ ∪ {`canary-s09-danh`,
    `canary-s09-thu`}, S16 = id cũ ∪ {`canary-s16-thu-khac`}, S07 = id cũ ∪ {`canary-s07`}; so bằng ĐẾM và tập canary (giá trị cấy, không id thật).
  - `NK5-AC-3 nguồn có ở bảng nạp của hai mã không được cộng, NOTICE chỉ nêu mã`: một snapshot nguồn `canary-chung` có dòng ở `stg_s09_item` và
    `stg_s16_can_chi_tiet` → không mã nào nhận; NOTICE bắt qua `client.on('notice')` khớp `/^NK5: nguồn dùng chung ở S09, S16 — bỏ qua 1$/`.
  - `chiều đỏ NK5-AC-3: bỏ lọc stg_tables` → nguồn bẫy lọt vào S16, ca gọi «S16» và số đếm.
  - `chiều đỏ NK5-AC-3: bỏ chặn dùng chung` → ca gọi «hai mã».
  - `NK5-AC-4 149 chỉ có chuỗi trong danh sách cho phép`: rút mọi `'...'` của tệp (bỏ `$$`), so tập cho phép ở Global Constraints.
  - `NK5-AC-4 toàn văn 149 (kể cả chú thích) không chứa giá trị nào của sổ`: đọc `real_name`, phần tử `source_ids`, `DISTINCT source` của
    `public` ở DB lượt; so khớp `lower()`; thông điệp chỉ số dòng.
  - Hai chiều đỏ AC-4: cấy chuỗi `'lạ'` → ca gọi tên chuỗi; cấy chú thích mang một giá trị lấy từ sổ DB lượt → ca gọi số dòng, không in giá trị.
- [ ] **Step 2: Chạy** pattern `'NK5-AC-(3|4)'` như Task 1 → FAIL.
- [ ] **Step 3: Viết khối SOURCE-IDS** — vòng `FOR r IN SELECT code, stg_tables FROM source_registry WHERE code IN ('S07','S09','S16')`; dựng
  tập nguồn bằng `EXECUTE format('SELECT DISTINCT s.source FROM airbnb_snapshots s WHERE s.source IS NOT NULL AND EXISTS (SELECT 1 FROM %I t
  WHERE t.snapshot_id = s.snapshot_id)', bang)` cho từng bảng qua `to_regclass`; gom vào bảng tạm `(code, source)`; nguồn ở ≥ 2 mã → xoá khỏi
  bảng tạm + `RAISE NOTICE 'NK5: nguồn dùng chung ở %s — bỏ qua %s', <mã nối ", ">, <số>`; `UPDATE … SET source_ids = source_ids || <mảng nguồn
  mới chưa có, sắp xếp>`.
- [ ] **Step 4: Chạy lại** → PASS; chạy lại Task 1 pattern → vẫn PASS (băm lần hai không đổi).
- [ ] **Step 5: Commit** `feat(db): 149 source_ids S07/S09/S16 suy từ bản thu, không literal (NK5)`.

### Task 3: Độ tươi đọc sổ mới — ca AC-2, AC-5 (CLI và app)

**Files:**
- Modify: `scripts/check-freshness.test.mjs`
- independent: false · phục vụ E2, E5

**Interfaces:**
- Consumes: `nk5Of`, `HAI_BAN`, `key` (có sẵn), `cli(schema, args)` (có sẵn, dòng 333).

- [ ] **Step 1: Viết ca**
  - `NK5-AC-2 S09/vn tuổi 103 fresh sau 149, 428 stale trước 149 — CLI và app`: snapshot S09 ở `stg_s09_item` 428 giờ, ở `stg_s09_danh_ba` 103 giờ;
    trước (`truoc: true`) cả hai bản đúng một hàng `["S09","vn",428,192,"stale"]`; sau `["S09","vn",103,192,"fresh"]`.
  - `NK5-AC-5 S07 active nhịp 48 …`: ma trận viết trước ba ô — tuổi 47 → `fresh`, 49 → `stale`; trước 149 không hàng S07; dòng CLI của ô 49 đúng
    `S07/vn: quá hạn — 49 giờ (SLO 48 giờ)`.
- [ ] **Step 2: Chạy** pattern `'NK5-AC-(2|5)'` → PASS ngay nếu Task 1–2 đúng (mã đo không đổi); FAIL thì sửa 149, không sửa mã đo.
- [ ] **Step 3: Commit** `test: NK5 AC-2, AC-5 độ tươi S09, S07 sau 149 — CLI và app`.

### Task 4: Ca dữ liệu thật — AC-7

**Files:**
- Modify: `scripts/check-freshness.test.mjs`
- independent: false · phục vụ E7

- [ ] **Step 1: Viết ca** `NK5-AC-7 dữ liệu thật: …` — chép `public.source_registry` vào lược đồ tạm (`CREATE TABLE … AS`), snapshot và bảng nạp
  đọc từ `public`; đo độc lập trước áp `max(collected_at)` của S09 chỉ trên `stg_s09_item`, sau áp trên hợp hai bảng; áp 149 với `search_path` lược
  đồ tạm trước, `public` sau (đọc bảng nạp thật, ghi sổ chép); khẳng định quan hệ: tuổi = đo độc lập, `status = age <= 192 ? fresh : stale`; S07 có hàng
  SLO 48 theo đo độc lập trên ba bảng S07; với S07/S09/S16 mọi nguồn trên snapshot ∈ `source_ids` đúng mã, không nguồn nào ở hai mã; hàng mã khác
  bằng nhau; băm `public.source_registry` trước = sau. Không snapshot S09 trong `public` → `t.skip("NK5-AC-7: DB không có bản thu S09")`.
- [ ] **Step 2: Chạy** `config:executors.test.nk_db` đủ ba tệp → PASS, KHÔNG có dòng skip «NK5-AC-7» (DB lượt mang dữ liệu máy thu).
- [ ] **Step 3: Commit** `test: NK5 AC-7 sổ khớp bản thu trên bản chép dữ liệu thật`.

### Task 5: Hồ sơ áp

**Files:**
- Create: `_acceptance/thuoc-s09-s07-nguon-kho/ho-so-ap.md`
- independent: false · không eval (hồ sơ cho chữ ký Cổng Bằng chứng)

- [ ] **Step 1: Viết** đủ năm thứ: lệnh áp (`psql … -f db/migrations/149_*.sql` từ `main`), số chạy thử (số lấy từ ca AC-7 của lượt chấm: tuổi
  S09 trước/sau, số nguồn cộng mỗi mã), sao lưu trước (`pg_dump -t source_registry`), cách lùi (khôi phục bảng từ bản sao lưu), lệnh kiểm sau
  (`node scripts/check-freshness.mjs` — S09/vn tươi, S07/vn có dòng).
- [ ] **Step 2: Commit** `docs(acceptance): NK5 hồ sơ áp 149`.
