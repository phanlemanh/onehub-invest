# NG5 danh bạ Người lên cloud — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `/ops/people` và hồ sơ một người chạy trên bản cloud từ sáu bảng Người, không ngày sinh, giới tính, mã tài khoản Zalo nào lên cloud.

**Architecture:** Máy thu thêm view `party_aliases` (bí danh Người). `sync-cloud` chép sáu bảng Người theo `CLOUD_ALLOW`. Bộ soát cột thêm bốn vế. Tệp DDL cloud và `ap.md` chờ lời riêng của Mạnh. Câu đọc của ba tệp `app/src/lib/ops/people*.ts` chọn nguồn tin theo hình DB: máy thu đọc `sale_offer_records` + `offer_project`, cloud đọc `sale_offers` + `offer_registry_link`. Vùng cần `registry_events` hay tin đã nghỉ mang cờ «Chỉ ở máy thu» trong dữ liệu trả về.

**Tech Stack:** Node `.mjs` (pipeline, `node --test`), PostgreSQL 16 + PostGIS (DB lượt `db/db-thu.sh`), Next.js 16 server component + `pg` (app, `node --import tsx --test`).

**Spec:** `docs/superpowers/specs/2026-12-05-danh-ba-nguoi-len-cloud-design.md`; hợp đồng `_acceptance/danh-ba-nguoi-len-cloud/contract.md` (duyệt 19/12), `evals.yaml` E1–E11.

**Thời điểm:** Mạnh chốt 19/12 «mang sang MSD». Kế hoạch này duyệt ở Cổng 1.5 trong đợt `dot0-cam-mau`; S3 mở ở đợt MSD, sau vòng nâng kit Delivery Loop 3.9.0 (ROADMAP mục 80). Trước S3 phải lấy main lại (merge, không rebase) và soát lại bốn điểm nối ở mục «Soát trước S3».

## Global Constraints

- Không bao giờ đưa ngày sinh, giới tính, mã tài khoản Zalo lên cloud (AGENTS.md luật 6, lời 18/11, 28/11). Mẫu cấm: `birth|dob|gender|ngay_sinh|gioi_tinh|zalo_(uid|id|user_id|account)`. `has_zalo`, `zalo_display_name`, khoá json `post_ids` không khớp mẫu.
- Leak gate chỉ thêm chỗ chặn, không nới: `registry_aliases`, `field_assertions`, `offer_project`, ba view gắn vẫn bị kiểm 0 dòng trên cloud.
- Tên nguồn thật không rời máy: bí danh `ten` chứa tên nguồn thật thì `value` thành `NULL`; mọi ô chữ, json, mảng đi qua bộ che HT26 (`che-ten-nguon-gia-tri.mjs`) rồi bộ soát fail-closed.
- `party_contacts` chỉ lên dòng `kind = 'sdt'`; `chat_profile` ở lại máy thu.
- `run_id` của `party_roles`, `party_contacts` ở lại máy thu.
- Không sửa migration đã commit; số migration mới do GS cấp lúc mở S3 (ghi `<NNN>` trong kế hoạch).
- Không chạy test chạm DB :5433 trên Mac mini khi không giữ s4; suite chạy trên DB lượt (`db/db-thu.sh … --chay`) hoặc trên M5.
- DDL cloud và lượt đẩy đầu chỉ chạy sau lời riêng của Mạnh (Hỏi-4), theo `ap.md`, từ `main`, sau khi PR gộp và Cổng Bằng chứng ký.
- Ba tệp dùng chung với NG7 (`app/src/lib/ops/people-loc.ts`, `app/src/components/ops/people/people-content.tsx`, `person-content.tsx`): NG5 sửa trước, nhát sửa nhỏ (vế `VERCEL`, nguồn dữ liệu cloud); NG7 chỉ chạm ba tệp sau khi NG5 vào main (GS phán 19/12).
- Chữ UI tiếng Việt, nhãn theo `CONTEXT.md`; component theo luật ReUI (`LocalOnlyAlert` có sẵn, không tự vẽ).

## Review Focus

1. **Máy thu đọc `party_aliases` mà mất mã tài khoản S03.** AC-1 lọc `tai_khoan_nguon` của S03 khỏi view; AC-6 đòi máy thu đọc `party_aliases` mà kết quả không đổi; `app/tests/danh-ba-nguoi-tren-ops.test.tsx` cấy đúng loại bí danh ấy (dòng 81, 86, 93). Hai câu của hợp đồng vênh nhau → Hỏi-8 ở Cổng 1.5. Kế hoạch viết theo khuyến nghị (lối c); Task 1, Task 2, Task 3 đổi theo lời Mạnh.
2. **Cloud có `party_roles` mà không nối được sang tin.** `sale_offers` trên cloud hôm nay không có `originating_system_key`, nên `r.subject_key` (`S06:<mã>`) không nối được. Task 2 thêm cột vào `CLOUD_ALLOW.sale_offers`, Task 4 thêm `ALTER TABLE … ADD COLUMN IF NOT EXISTS`; ca E6 nối trên lược đồ khuôn cloud.
3. **Bộ lọc «Tin đã nghỉ» trên cloud.** `sale_offers` cloud chỉ có tin sống (view PL14), không có `retired_at`. Trên cloud vùng tin với lọc `nghi` trả cờ `chiMayThu` thay vì bảng rỗng; hàng số vẫn từ `party_activity_stats`. Ca E6 ghim.
4. **Cloud chưa áp DDL, máy thu chưa áp migration.** Lượt sync bỏ qua đúng bảng vắng với một dòng nêu tệp, chép mọi bảng khác; trang hiện «Chỉ ở máy thu» khi DB không có `parties`. Ca E2 và E6 ghim cả hai.
5. **Câu đọc trên cloud chạm bảng chỉ ở máy thu.** Mọi câu của ba tệp `people*.ts` chạy trên lược đồ khuôn cloud không có `sale_offer_records`, `offer_project`, `registry_events`, `registry_aliases`; một lỗi 42P01 là đỏ. Ca E6 chạy trọn bộ lọc và mọi vùng hồ sơ.

## Soát trước S3 (đợt MSD, sau khi lấy main)

- `git diff <merge-base cũ>..origin/main -- app/src/lib/ops/people*.ts app/src/components/ops/people pipeline/sync-cloud.mjs` rỗng, hoặc đọc lại từng đoạn đổi và sửa tên hàm trong kế hoạch.
- Cột của `sale_offers`, `offer_registry_link` trên máy thu khớp mục «Điểm nối» dưới (một câu `information_schema` chỉ đọc, giữ s4 hoặc trên M5).
- Số migration kế: hỏi GS một dòng, kèm sha.
- NG7 chưa vào main với ba tệp dùng chung; nếu đã vào thì báo GS trước khi sửa.

## Điểm nối (đọc 19/12 trên main `e22d855dc` gộp main)

- `pipeline/sync-cloud.mjs`: `FILL` (dòng 62), `CLOUD_ALLOW` (115), `BANG_TUY_CHON` (360), `LOCAL_ONLY_ROWS` (532), `IMAGE_ONLY_ROWS` (539), `leakGate` (1187), `piiColumnLeaks` (1228), `syncOnce` bỏ qua bảng tuỳ chọn (1415).
- `app/src/lib/ops/people-ho-so.ts`: `TIN_CUA` (60) nối `sale_offer_records`; `coBang` (68); `docLichSu` (459) đọc `registry_events`, `registry_aliases`; `docTin` (385); `docBangChung` (526).
- `app/src/lib/ops/people-loc.ts`: `TIN_SONG_O = "o.retired_at IS NULL"` (23); lọc tên/SĐT đọc `registry_aliases` (159–162); lọc khu, dự án đọc `sale_offer_records`, `offer_project` (175–207); `mucLocDuAn` (451).
- `app/src/lib/ops/people.ts`: đọc `registry_aliases` (dòng 9, 107, 111, 140, 148, 189).
- `app/src/components/ops/people/people-content.tsx:34`, `person-content.tsx:16`: `process.env.VERCEL === "1" || (await localOnlyTable("parties"))`.
- `offer_registry_link.project_node_id` khác NULL đúng khi `offer_project.status = 'mot_du_an'` (migration 148), nên `SELECT DISTINCT offer_id, project_node_id FROM offer_registry_link WHERE project_node_id IS NOT NULL` tương đương `offer_project … WHERE status = 'mot_du_an'`.
- Khuôn test có sẵn để chép: `pipeline/sync-cloud-danh-ba.test.mjs` (DN4: bảng tuỳ chọn, cloud giả, leak gate), `pipeline/scripts/do-danh-ba-cloud.mjs` (lượt khô, đo hai phía), `app/tests/ho-so-360-nguoi.test.tsx` (`schemaUrl(S)` đặt `search_path` vào lược đồ cấy, prerender trang).

## Thứ tự và độc lập

| Task | Phục vụ | Phụ thuộc | independent |
|---|---|---|---|
| 1 View `party_aliases` | E1 | — | true |
| 2 Sáu bảng Người trong sync | E2, E3, E8 | 1 (tên view) | false |
| 3 Bộ soát bốn vế | E4, E8 | 2 (cùng tệp) | false |
| 4 DDL cloud + `ap.md` | E5 | 2 (`CLOUD_ALLOW`) | false |
| 5 Câu đọc hai nơi + hai component | E6, E10, E11 | 1 | false (ba tệp chung NG7: sửa trước NG7) |
| 6 Lượt khô và đo hai phía | E7, E9 | 2, 3 | false |
| 7 Hồi quy + kiểm module | E8 | 1–6 | false |

Task 1 và Task 5 chạy song song được nếu cần; còn lại tuần tự vì cùng `pipeline/sync-cloud.mjs`.

---

### Task 1: View `party_aliases` trên máy thu

**Files:**
- Create: `db/migrations/<NNN>_party_aliases.sql`
- Test: `pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs`

**Interfaces:**
- Produces: view `party_aliases(id, object_key, kind, value, source, first_seen, retired_at)`.

- [ ] **Step 1: Viết test đỏ** `NG5-AC-1/*` trên lược đồ cấy (`db/db-thu.sh`): cấy bí danh `pty_` ba loại × S03/S05/S06, `sdt_bam`, `bld_`/`stk_`/`unt_`/`prc_`; assert `count(*) FROM party_aliases` bằng câu đếm thẳng `registry_aliases WHERE object_key LIKE 'pty\_%' AND kind IN ('ten','tai_khoan_nguon','sdt')` trừ phần Hỏi-8; 0 dòng `sdt_bam`; 0 dòng khác `pty_`; `pg_stat_user_tables.n_tup_ins` của mọi bảng có sẵn không đổi sau khi áp; áp lần hai không lỗi; dòng đầu tệp khớp `/^-- Lùi: DROP VIEW IF EXISTS party_aliases;/`.
- [ ] **Step 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_ng5v --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-len-cloud.itest.mjs` → FAIL «relation party_aliases does not exist».
- [ ] **Step 3: Viết migration** — `CREATE OR REPLACE VIEW party_aliases AS SELECT id, object_key, kind, value, source, first_seen, retired_at FROM registry_aliases WHERE object_key LIKE 'pty\_%' AND kind IN ('ten','tai_khoan_nguon','sdt')`. Theo Hỏi-8 lối c: view KHÔNG lọc S03; lọc đi ở `LOCAL_ONLY_ROWS` (Task 2). Theo lối a hay b: thêm `AND NOT (kind = 'tai_khoan_nguon' AND source = 'S03')`.
- [ ] **Step 4: Chạy lại, thấy xanh.**
- [ ] **Step 5: Commit** `feat(db): NG5 view bí danh Người (danh-ba-nguoi-len-cloud)`.

### Task 2: Sáu bảng Người trong `sync-cloud`

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`FILL`, `CLOUD_ALLOW`, `BANG_TUY_CHON`, `LOCAL_ONLY_ROWS`, bước đọc bí danh `ten`)
- Test: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`

**Interfaces:**
- Consumes: view `party_aliases` (Task 1).
- Produces: `export const BANG_NGUOI = Object.freeze(["parties","party_aliases","party_roles","party_contacts","party_activity_stats","party_activity_weeks"])`; `export const DDL_NGUOI = "docs/ops/cloud-schema-catchup-<ngày S3>-danh-ba-nguoi.sql"`; mục `CLOUD_ALLOW` cho sáu bảng (cột như bảng thiết kế mục 2; hai bảng NG1 lấy trọn cột trừ cột tên khớp mẫu cấm, liệt đích danh lúc S3 từ `\d` trên DB lượt); `CLOUD_ALLOW.sale_offers` thêm `"originating_system_key"`.

- [ ] **Step 1: Viết test đỏ** theo khuôn `sync-cloud-danh-ba.test.mjs`:
  - `NG5-AC-2/trong-fill`: sáu tên trong `FILL`, mỗi tên trong `BANG_TUY_CHON` trỏ `DDL_NGUOI`; `CLOUD_ALLOW.party_roles` không có `run_id`.
  - `NG5-AC-2/payload`: cloud giả có sáu bảng; payload mỗi bảng ⊆ `CLOUD_ALLOW`; cấy cột `x_moi` vào `parties` máy thu → không lên; `party_contacts` cấy một dòng `chat_profile` → không lên.
  - `NG5-AC-2/bo-qua-cloud`: cloud giả thiếu sáu bảng → đúng sáu dòng «bỏ qua … áp <DDL_NGUOI>», `sale_offers` vẫn chép.
  - `NG5-AC-2/bo-qua-may-thu`: máy thu chưa có view `party_aliases` → đúng một dòng nêu migration, năm bảng Người khác vẫn chép.
  - `NG5-AC-2/s03` (lối c): cấy `tai_khoan_nguon` S03 → không có trong payload `party_aliases`.
  - `NG5-AC-3/ten-nguon`: tên nguồn thật (bộ nạp sổ nguồn của kho, dạng tên miền và một biến thể) cấy vào `value` một bí danh `ten` → gửi `NULL`; cấy vào `evidence` một `party_roles` → ô json mang `S0x`; `che: false` → lượt dừng ở pha soát, thông điệp nêu bảng, cột, không câu nạp nào.
  - `NG5-AC-6/khoa-tin`: payload `sale_offers` có `originating_system_key`.
- [ ] **Step 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_ng5s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba-nguoi.test.mjs`.
- [ ] **Step 3: Sửa `sync-cloud.mjs`**. Sáu tên vào `FILL` sau `registry_building_listing_counts`, `parties` đứng trước năm bảng con. `LOCAL_ONLY_ROWS.party_contacts = "kind <> 'sdt'"`. Lối c: `LOCAL_ONLY_ROWS.party_aliases = "kind = 'tai_khoan_nguon' AND source = 'S03'"`. Bí danh `ten` chứa tên nguồn thật → `NULL` bằng cùng biểu thức che `sale_offers.seller_name` (`maskedSourceExpr`/`MASKED_COLS`), thêm `party_aliases: ["value"]` với điều kiện `kind = 'ten'`. Máy thu thiếu view → dùng `banChieuVangMayThu`-kiểu bỏ qua với dòng nêu tệp migration.
- [ ] **Step 4: Chạy lại, thấy xanh; chạy E8** — `node --test pipeline/sync-cloud.test.mjs pipeline/scripts/sync-cloud-pii.test.mjs pipeline/scripts/soat-tang-a.test.mjs` xanh.
- [ ] **Step 5: Commit** `feat(pipeline): NG5 sáu bảng Người lên cloud (danh-ba-nguoi-len-cloud)`.

### Task 3: Bộ soát đường cloud thêm bốn vế

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`piiColumnLeaks`, `leakGate`)
- Test: `pipeline/sync-cloud-danh-ba-nguoi.test.mjs`

**Interfaces:**
- Produces: `export const MAU_COT_CAM = /(birth|dob|gender|ngay_sinh|gioi_tinh|zalo_(uid|id|user_id|account))/i`; vi phạm dạng chuỗi có tên bảng, cột (và khoá json) như vi phạm có sẵn.

- [ ] **Step 1: Viết test đỏ** `NG5-AC-4/*`, mỗi ca một cloud giả, assert đúng một vi phạm có tên: cột `x_moi` ở `parties` (ngoài `CLOUD_ALLOW`); cột `ngay_sinh` ở một bảng `public` bất kỳ ngoài sáu bảng; khoá `gioi_tinh` trong `evidence` của một dòng `party_roles`; khoá `zalo_uid` trong `evidence` của một dòng `party_contacts`; một dòng `party_contacts` `kind = 'chat_profile'`; một dòng `registry_aliases`; lối c: một dòng `party_aliases` `tai_khoan_nguon` S03. Đối chứng: cột `has_zalo` và khoá `post_ids` → 0 vi phạm; cloud sạch → 0. Ca `pha-gate`: vi phạm ở pha gate → `syncOnce` dừng, 0 câu nạp.
- [ ] **Step 2: Chạy, thấy đỏ** (lệnh như Task 2).
- [ ] **Step 3: Sửa `piiColumnLeaks`** (vế 1 phủ sáu bảng, vế 2 quét `information_schema.columns` của `public` theo `MAU_COT_CAM`, vế 3 `jsonb_object_keys` đệ quy một tầng trên `evidence` của `party_roles`, `party_contacts`) và `leakGate` (vế 4 `party_contacts` `kind <> 'sdt'`; lối c vế 5 `party_aliases` S03). Không bỏ kiểm nào có sẵn.
- [ ] **Step 4: Chạy lại, thấy xanh; chạy E8.**
- [ ] **Step 5: Commit** `feat(pipeline): NG5 bộ soát cột cấm và dòng cấm trên cloud (danh-ba-nguoi-len-cloud)`.

### Task 4: Tệp DDL cloud và `ap.md`

**Files:**
- Create: `docs/ops/cloud-schema-catchup-<ngày S3>-danh-ba-nguoi.sql` (= `DDL_NGUOI`)
- Create: `_acceptance/danh-ba-nguoi-len-cloud/ap.md`
- Test: `pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`

**Interfaces:**
- Consumes: `CLOUD_ALLOW`, `BANG_NGUOI`, `DDL_NGUOI` (Task 2).

- [ ] **Step 1: Viết test đỏ** `NG5-AC-5/*` trên DB lượt trống: áp tệp hai lần không lỗi; cột mỗi bảng Người đúng bằng `CLOUD_ALLOW[t]`; khoá chính như máy thu; `pg_constraint` không có khoá ngoại trên sáu bảng; có bốn chỉ mục `party_aliases(object_key)`, `party_aliases(kind, value)`, `party_roles(party_key)`, `party_contacts(party_key)` và `sale_offers(source, originating_system_key)`; `has_table_privilege('anon', t, 'SELECT')` sai với cả sáu (dựng role `anon`, `authenticated` trong DB lượt); nhãn `ref_lookup` mà ba tệp `people*.ts` đọc (`registry_status`, `alias_kind`, `assertion_method`, `evidence_tier`, `registry_event_kind`) có mặt; dòng đầu tệp là lệnh lùi. `ap.md` có năm tiêu đề (lệnh áp, số chạy thử, sao lưu trước, cách lùi, lệnh kiểm sau) cho cả DDL cloud và migration máy thu, cộng ba dòng cỡ bảng kể cả chỉ mục, chỗ trống gói Supabase, ngưỡng dừng «cỡ > nửa chỗ trống thì hỏi Mạnh».
- [ ] **Step 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_ng5d --chay node --test --test-concurrency=1 pipeline/tests/danh-ba-nguoi-ddl.itest.mjs`.
- [ ] **Step 3: Viết tệp DDL** (`CREATE TABLE IF NOT EXISTS`, `ALTER TABLE sale_offers ADD COLUMN IF NOT EXISTS originating_system_key text`, `CREATE INDEX IF NOT EXISTS`, `REVOKE ALL … FROM anon, authenticated`, `INSERT INTO ref_lookup … ON CONFLICT DO NOTHING`; nhãn nào cloud đã có thì đọc catalog cloud chỉ đọc lúc S3 rồi ghi trong `ap.md`) và `ap.md` (số chạy thử lấy từ Task 6 `--kho`).
- [ ] **Step 4: Chạy lại, thấy xanh.**
- [ ] **Step 5: Commit** `docs(ops): NG5 tệp DDL cloud và hồ sơ áp (danh-ba-nguoi-len-cloud)`.

### Task 5: Câu đọc hai nơi và hai component

**Files:**
- Create: `app/src/lib/ops/people-nguon.ts`
- Modify: `app/src/lib/ops/people.ts`, `app/src/lib/ops/people-ho-so.ts`, `app/src/lib/ops/people-loc.ts`
- Modify (vùng NG7, GS cho NG5 sửa trước): `app/src/components/ops/people/people-content.tsx:34`, `app/src/components/ops/people/person-content.tsx:16`, và component vẽ vùng nhận cờ `chiMayThu` (tên tệp chốt lúc S3, nhắn GS trước khi sửa)
- Test: `app/tests/danh-ba-nguoi-len-cloud.test.tsx`

**Interfaces:**
- Produces trong `people-nguon.ts`:
  - `export type NguonTin = { cloud: boolean }`
  - `export async function docNguon(q: Q): Promise<NguonTin>` — `cloud = to_regclass('sale_offer_records') IS NULL`.
  - `export function bangTin(n: NguonTin): "sale_offer_records" | "sale_offers"`
  - `export function tinSong(n: NguonTin, o: string): string` — máy thu `${o}.retired_at IS NULL`, cloud `TRUE`.
  - `export function duAnCuaTin(n: NguonTin): string` — máy thu `SELECT offer_id, project_node_id FROM offer_project WHERE status = 'mot_du_an'`, cloud `SELECT DISTINCT offer_id, project_node_id FROM offer_registry_link WHERE project_node_id IS NOT NULL`.
- `Vung<T>` (people-ho-so.ts:39) thêm nhánh `{ ok: false; chiMayThu: true }`; `docLichSu` trả sự kiện gộp/tách rỗng kèm `chiMayThu: true` khi `registry_events` vắng; `docTin` với `tt = 'nghi'` trên cloud trả `chiMayThu: true`.
- Câu nối vai → tin giữ nguyên ở hai nơi: `o.source = left(r.subject_key, 3) AND o.originating_system_key = substr(r.subject_key, 5)`.

- [ ] **Step 1: Viết test đỏ** theo khuôn `ho-so-360-nguoi.test.tsx`, lược đồ `S` khuôn cloud: sáu bảng Người là bảng, `sale_offers` là bảng (có `originating_system_key`, không `retired_at`), `offer_registry_link` là bảng, `areas`/`asset_nodes`/`ref_lookup` là view trỏ `public`; KHÔNG có `sale_offer_records`, `offer_project`, `registry_events`, `registry_aliases`; `process.env.VERCEL = "1"`. Ca:
  - `NG5-AC-6/danh-sach`: prerender `/ops/people` không chữ «Chỉ ở máy thu», có N dòng bằng số người cấy; lọc dự án (qua `offer_registry_link`), khu, «Sẵn sàng gọi» ra đúng tập người cấy; tìm theo tên, SĐT ra đúng người.
  - `NG5-AC-6/ho-so`: prerender `/ops/people/<party_key>` hiện hàng số, tin, vùng hoạt động, dự án, bằng chứng; vùng lịch sử gộp hiện «Chỉ ở máy thu»; lọc tin `nghi` hiện «Chỉ ở máy thu».
  - `NG5-AC-6/khong-42p01`: bọc `pool.query` đếm lỗi mã `42P01` qua mọi ca trên → 0.
  - `NG5-AC-6/vai`: vai `ops`, `admin`, `owner` thấy giá trị bí danh; vai Người xem thấy số đếm và mã, không thấy tên, SĐT (Hỏi-2).
  - `NG5-AC-6/khong-parties`: lược đồ không có `parties` → «Chỉ ở máy thu» cấp trang.
  - `NG5-AC-6/may-thu`: lược đồ khuôn máy thu (không `VERCEL`), cùng dữ liệu cấy → kết quả mọi hàm bằng bản chụp chạy trên mã trước sửa (chụp trước Step 3: chạy cùng ca trên một worktree tạm ở commit gốc, ghi JSON vào `.acceptance-runs/danh-ba-nguoi-len-cloud/`; không dùng `git stash`).
  - `NG5-AC-6/ten-bang`: `grep -c registry_aliases` trên ba tệp `people*.ts` bằng 0.
- [ ] **Step 2: Chạy, thấy đỏ** — `cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/danh-ba-nguoi-len-cloud.test.tsx`.
- [ ] **Step 3: Viết `people-nguon.ts`, đổi ba tệp**: thay `registry_aliases` → `party_aliases`; thay `sale_offer_records` → `${bangTin(n)}`, `TIN_SONG_O` → `tinSong(n, "o")`, `offer_project op … status = 'mot_du_an'` → CTE từ `duAnCuaTin(n)`; `docNguon` gọi một lần mỗi hàm đọc. Hai component bỏ vế `process.env.VERCEL === "1"`, giữ `localOnlyTable("parties")`; vùng có `chiMayThu` vẽ `LocalOnlyAlert` có sẵn.
- [ ] **Step 4: Chạy lại, thấy xanh; chạy test NG2, NG3 có sẵn** — `cd app && bash ../db/db-thu.sh oneinvest_suite_ng5a --chay node --import tsx --test --test-concurrency=1 tests/ho-so-360-nguoi.test.tsx tests/danh-ba-nguoi-tren-ops.test.tsx tests/danh-ba-nguoi-doi-chieu.test.tsx` xanh; E11 `config:executors.design.ng5_gate` xanh; `cd app && npx tsc --noEmit` xanh.
- [ ] **Step 5: Commit** `feat(ops): NG5 danh bạ Người đọc được trên cloud (danh-ba-nguoi-len-cloud)`.

### Task 6: Lượt khô và đo hai phía

**Files:**
- Create: `pipeline/scripts/do-danh-ba-nguoi-cloud.mjs`
- Test: `pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`

**Interfaces:**
- Consumes: `runKho` (sync-cloud.mjs:1815), `BANG_NGUOI`, `leakGate`.
- Produces: CLI `--kho` (E7: số dòng payload mỗi bảng Người = đếm thẳng độc lập, 0 vi phạm tên nguồn, 0 cột cấm, giây pha đọc ≤ 60, lượt tăng dần ngay sau gửi 0 dòng Người, ca đổi `status`/`retracted_at`/xoá vai gửi đúng 2 dòng đổi + 1 khoá xoá, in số theo nguồn cho `tai_khoan_nguon` và `pg_total_relation_size`) và `--hai-phia` (E9: đếm người theo nguồn × trạng thái, bí danh theo loại, vai, liên hệ ở hai phía cùng giờ; lệch ≤ số dòng mới giữa hai lần đọc; `leakGate` 0).

- [ ] **Step 1: Viết test đỏ** cho phần tính thuần (so hai bảng đếm, ngưỡng lệch, định dạng dòng in) theo khuôn `do-danh-ba-cloud.test.mjs`, không DB.
- [ ] **Step 2: Chạy, thấy đỏ** — `node --test pipeline/scripts/do-danh-ba-nguoi-cloud.test.mjs`.
- [ ] **Step 3: Viết script**; ca đổi của E7 chạy trên bản chép trọn DB máy thu ở M5 (không chạy trên :5433 Mac mini khi không giữ s4).
- [ ] **Step 4: Chạy lại test xanh; chạy `--kho` trên M5**, ghi số vào `ap.md` (Task 4) mục «số chạy thử».
- [ ] **Step 5: Commit** `feat(pipeline): NG5 lượt khô và đo hai phía danh bạ Người (danh-ba-nguoi-len-cloud)`.

### Task 7: Hồi quy và kiểm module

- [ ] **Step 1:** E8 `config:executors.test.ng5_ca_cu` xanh.
- [ ] **Step 2:** `/verify` cho `pipeline`, `app` (typecheck, test đã nêu, build).
- [ ] **Step 3:** `bash scripts/pre-merge-check.sh --base origin/main` sạch phần hồ sơ này.
- [ ] **Step 4:** Đổi `contract.md` `status: implemented`, commit, chuyển S4.

Sau S4 và Cổng Bằng chứng: E9 và AC-8 chỉ chạy trong lượt áp theo `ap.md`, sau lời riêng của Mạnh (Hỏi-4).
