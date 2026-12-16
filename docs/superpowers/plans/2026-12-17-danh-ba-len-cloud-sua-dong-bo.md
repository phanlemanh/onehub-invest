# DN8 sửa đồng bộ danh bạ — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bốn bảng chiếu danh bạ trên máy thu được tính sẵn và làm tươi theo tuổi, để lượt sync trọn có năm bảng dưới trần 1.500 s và bộ soát không còn đếm nhầm số tầng.

**Architecture:** Migration 175 đổi bốn view chiếu thành view tính `v_chieu_*`, dựng bốn BẢNG cùng tên cũ và hàm `lam_tuoi_ban_chieu()` (dựng `_moi` rồi đổi tên trong giao dịch ngắn có `lock_timeout`). Tác vụ `cloud-sync.sh` gọi bước làm tươi theo tuổi sau `sync-cloud`, ngoài `job_run`. `sync-cloud.mjs` xét trạng thái bản chiếu trước pha đọc và soát cột tầng bằng miễn hẹp N chữ số.

**Tech Stack:** PostgreSQL 16 + PostGIS, pgcrypto (`hmac`); Node .mjs (`node:test`, `pg` mượn từ `app/`); bash 3.2 (`scripts/cloud-sync.sh`).

**Spec:** `docs/superpowers/specs/2026-12-17-danh-ba-len-cloud-sua-dong-bo-design.md` · hợp đồng `_acceptance/danh-ba-len-cloud-sua-dong-bo/contract.md` · evals `…/evals.yaml`

## Global Constraints

- Số migration: **175** (giám sát cấp; tách thì 176). Không sửa 173, 174 (hook chặn).
- 175 áp lại được: `ALTER VIEW … RENAME` chỉ khi đối tượng còn là view; `CREATE TABLE IF NOT EXISTS`; `CREATE OR REPLACE FUNCTION`.
- Tên giữ nguyên: `registry_building_names`, `registry_units`, `registry_code_hashes`, `registry_building_listing_counts` (bảng). `registry_buildings` giữ là view.
- Khoá chính như cloud: `(building_key, name)` · `unit_key` · `(code_hmac, object_key)` · `building_key`.
- Khoá HMAC đọc từ GUC `onehub.danh_ba_khoa`; không bao giờ in khoá, mã hay giá trị cấy ra stdout/stderr hay thông điệp lỗi.
- Đổi tên trong `SET LOCAL lock_timeout = '5s'`; không TRUNCATE, không DELETE trên bảng đang có người đọc.
- Ngưỡng tuổi: `CLOUD_SYNC_CHIEU_TUOI_GIAY`, mặc định `72000` (Hỏi-2). Cảnh báo bản chiếu cũ: 48 giờ. Trần làm tươi: `statement_timeout` 30 phút.
- Bước làm tươi KHÔNG qua `job_run`; lỗi in đúng `JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu mã <n>`; mã thoát của tác vụ là mã của lượt sync.
- Miễn ở `registry_units.floor` (Hỏi-1): mã toàn chữ số dài ≤ N; N = số chữ số của tầng số lớn nhất trên DB lúc soát. Mã số dài hơn N và mã có chữ cái vẫn chặn.
- Test chạm DB chỉ trên DB của riêng lượt `oneinvest_suite_*` qua `db/db-thu.sh --chay`; trên Mac mini chỉ khi giữ s4, mặc định chấm trên M5.
- Không thêm plist launchd, không DDL cloud, không sync thật trong vòng này. Không tên nguồn thật, IP, tên máy trong commit.

## Review Focus

1. **Mã cấy vào cột tầng làm phình N.** Tính N từ tầng số lớn nhất mà KHÔNG trùng mã sống, không thì cấy «1234» đẩy N lên 4 và tự miễn chính nó. Ca `tang-so-dai` ở Việc 3 ghim điều này.
2. **Áp lại 173/174 sau 175.** `CREATE OR REPLACE VIEW registry_units` trên một BẢNG thì lỗi. `apDanhBaCloud` chỉ áp 173, 174 khi 175 chưa có; ca `ap-sau-175` ở Việc 1.
3. **Hai lượt làm tươi chồng nhau** (tác vụ và lượt chạy tay). Lượt sau thấy khoá tư vấn đang giữ thì CLI in «đang có lượt làm tươi khác» và thoát 0; ca `dang-chay` ở Việc 2.
4. **Bản chiếu làm tươi ra rỗng** (DB không có căn). Sync không được tráo bảng rỗng lên cloud; ca `chieu-rong` ở Việc 3 (bỏ qua có tên khi `so_dong` của `registry_units` bằng 0).
5. **Lượt làm tươi bị huỷ giữa chừng** (statement_timeout, mất kết nối). Cả hàm là một giao dịch nên không sót `_moi`, `_cu`; lượt sau chạy lành. Ca `sau-huy` ở Việc 1.

---

### Việc 1: Migration 175 — bốn bảng chiếu tính sẵn và hàm làm tươi

Phục vụ E1, E2 (AC-1, AC-2). `independent: false` (Việc 2–5 dựa vào nó).

**Files:**
- Create: `db/migrations/175_ban_chieu_tinh_san.sql`
- Create: `pipeline/tests/ban-chieu-tinh-san.itest.mjs`
- Modify: `pipeline/lib/ap-danh-ba-cloud.mjs` (danh sách migration, áp có điều kiện, làm tươi theo khoá)

**Interfaces:**
- Produces (SQL):
  - `v_chieu_building_names`, `v_chieu_units`, `v_chieu_code_hashes` (thân 174, đọc `v_chieu_units` qua phụ thuộc OID), `v_chieu_listing_counts`.
  - Bảng `danh_ba_chieu_phien(id boolean PRIMARY KEY DEFAULT true CHECK (id), lam_luc timestamptz NOT NULL, giay numeric NOT NULL, so_dong jsonb NOT NULL, khoa_kiem text NOT NULL)` — `so_dong` = `{"registry_units": n, …}`; `khoa_kiem` = `encode(hmac('dn8-khoa-kiem', <khoá>, 'sha256'), 'hex')` (dấu khoá, không lộ khoá).
  - `lam_tuoi_ban_chieu() RETURNS jsonb` — trả `{"lam_luc", "giay", "so_dong"}`. Lỗi có tên: khoá vắng → thông điệp chứa `onehub.danh_ba_khoa`; khoá tư vấn đang giữ → thông điệp chứa `đang có lượt làm tươi khác`. GUC thử `onehub.chieu_cho_truoc_doi_ten` (giây, mặc định 0) → `pg_sleep` giữa pha dựng và pha đổi tên.
- Produces (JS, `pipeline/lib/ap-danh-ba-cloud.mjs`):
  - `MIG_DANH_BA_CLOUD = ["173_…", "174_…", "175_ban_chieu_tinh_san.sql"]`
  - `apDanhBaCloud(url, { khoa } = {}) → Promise<string>`: áp 172 (nếu cần), 173 + 174 chỉ khi `to_regclass('danh_ba_chieu_phien')` vắng, rồi 175; có `khoa` thì gọi `lamTuoiNeuLechKhoa`.
  - `lamTuoiNeuLechKhoa(client, khoa) → Promise<boolean>`: đặt GUC phiên, so `khoa_kiem` của phiên với dấu tính trong JS (`createHmac('sha256', khoa).update('dn8-khoa-kiem')` — cùng phép với `hmac('dn8-khoa-kiem', khoá, 'sha256')` của pgcrypto), lệch hoặc rỗng thì gọi hàm; trả `true` khi đã làm tươi.

- [ ] **Bước 1: Viết test hỏng** — `pipeline/tests/ban-chieu-tinh-san.itest.mjs`, khuôn `danh-ba-len-cloud.itest.mjs` (khoá thử `randomBytes(24)`, từ chối DB không phải `oneinvest_suite_*`, ca đổi dữ liệu trong `BEGIN … ROLLBACK` hoặc dựng lại). Tên ca đúng chuỗi của evals:
  - `DN8-AC-1/khop-view`: sau `apDanhBaCloud(DB, { khoa })`, với mỗi cặp (bảng, view tính): `SELECT count(*) FROM (TABLE t EXCEPT ALL TABLE v) x` và chiều ngược đều 0; thông điệp `DN8-AC-1 <bảng> thừa <a> thiếu <b>`.
  - `DN8-AC-1/khoa-chinh`: cột khoá chính đọc từ `pg_index` bằng đúng bốn bộ ở Global Constraints; `relkind` của `registry_buildings` = `v`, của bốn bảng = `r`.
  - `DN8-AC-1/ap-hai-lan`: áp 175 lần nữa không lỗi, số dòng bốn bảng không đổi.
  - `DN8-AC-1/do-chieu`: xoá một dòng `registry_units` (trong giao dịch) → hàm so ở ca `khop-view` trả lệch có tên `registry_units` và hai số — chiều đỏ.
  - `DN8-AC-2/khoa-vang`: phiên không đặt khoá gọi hàm → lỗi chứa `onehub.danh_ba_khoa`; `lam_luc` và số dòng như trước; `0` bảng tên `%\_moi` / `%\_cu` trong `pg_class`.
  - `DN8-AC-2/doc-trong-luc-dung`: phiên B đặt `onehub.chieu_cho_truoc_doi_ten = 5` rồi gọi hàm (không await); sau 1 s phiên A với `lock_timeout = '2s'` đếm `registry_units` → bằng số cũ, không lỗi; B xong → A (giao dịch mới) thấy `lam_luc` mới; 0 bảng `_moi`/`_cu`.
  - `DN8-AC-2/doc-giu-bang`: A `BEGIN; SELECT 1 FROM registry_units LIMIT 1` (giữ), B gọi hàm → lỗi chứa `lock timeout`; sau đó A đọc tiếp được, bốn bảng giữ `lam_luc` cũ.
  - `DN8-AC-2/do-truncate`: chiều đỏ — bản thử của hàm (tạo trong lược đồ phủ `dn8t<pid>`) TRUNCATE `registry_units` thật ở pha dựng → ca đọc trong lúc dựng của A lỗi `lock timeout` trên `registry_units`; test khẳng định nó đỏ đúng chữ ấy.
  - `DN8-RF/ap-sau-175` (Review Focus 2): gọi `apDanhBaCloud` lần hai trên DB đã có 175 → không lỗi.
  - `DN8-RF/sau-huy` (Review Focus 5): phiên đặt `statement_timeout = '1s'` + `onehub.chieu_cho_truoc_doi_ten = 3` gọi hàm → lỗi huỷ; rồi gọi lại không GUC → lành, 0 `_moi`/`_cu`.
  - `DN8-RF/dang-chay` (Review Focus 3): B giữ `pg_advisory_lock` với đúng khoá hàm dùng, A gọi hàm → lỗi chứa `đang có lượt làm tươi khác`.

- [ ] **Bước 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_dn4b --chay node --test --test-concurrency=1 pipeline/tests/ban-chieu-tinh-san.itest.mjs` (trên M5 hoặc khi giữ s4). Kỳ vọng: đỏ vì `175_ban_chieu_tinh_san.sql` chưa có.

- [ ] **Bước 3: Viết 175.** Thứ tự trong tệp: (a) bốn `DO` đổi tên view khi `relkind = 'v'`; (b) `CREATE OR REPLACE VIEW v_chieu_code_hashes` lặp đúng thân 174 nhưng trỏ `v_chieu_units` (đổi tên đã giữ phụ thuộc; câu này chỉ để tệp tự đủ khi áp lên DB đã đổi tên); (c) `CREATE TABLE IF NOT EXISTS <t> AS SELECT * FROM v_chieu_* WITH NO DATA` + `ALTER TABLE … ADD CONSTRAINT <t>_pkey PRIMARY KEY (…)` trong `DO` bỏ qua khi đã có; (d) bảng phiên; (e) hàm `LANGUAGE plpgsql`. Thân hàm theo design §1: khoá tư vấn `pg_try_advisory_xact_lock(hashtext('lam_tuoi_ban_chieu'))`; `DROP TABLE IF EXISTS <t>_moi`; dựng `registry_building_names_moi`, `registry_units_moi` từ view tính; `registry_code_hashes_moi` = thân 174 với nhánh căn nối `registry_units_moi` thay view (giữ `DISTINCT`, bốn nhánh); `registry_building_listing_counts_moi`; khoá chính `<t>_moi_pkey`; `pg_sleep(coalesce(nullif(current_setting('onehub.chieu_cho_truoc_doi_ten', true), '')::numeric, 0))`; `set_config('lock_timeout', '5s', true)`; mỗi bảng: `ALTER TABLE <t> RENAME TO <t>_cu`, `ALTER TABLE <t>_moi RENAME TO <t>`, `DROP TABLE <t>_cu`, `ALTER INDEX <t>_moi_pkey RENAME TO <t>_pkey`; `INSERT … ON CONFLICT (id) DO UPDATE` vào phiên. Header theo `/new-migration`, ghi «KHÔNG sync cloud: danh_ba_chieu_phien, view v_chieu_*».

- [ ] **Bước 4: Sửa `ap-danh-ba-cloud.mjs`** theo Interfaces.

- [ ] **Bước 5: Chạy lại, thấy xanh** — cùng lệnh Bước 2. Kỳ vọng: mọi ca PASS; ghi số giây làm tươi trên bản chép ra nhật ký test (`DN8 làm tươi: <giây> s`).

- [ ] **Bước 6: Commit** — `feat(db): DN8 sửa đồng bộ danh bạ — migration 175 bảng chiếu tính sẵn (danh-ba-len-cloud-sua-dong-bo)`

### Việc 2: Bước làm tươi theo tuổi trong tác vụ cloud-sync

Phục vụ E4 (AC-4). `independent: false` (cần Việc 1).

**Files:**
- Create: `pipeline/lam-tuoi-ban-chieu.mjs`
- Create: `pipeline/lam-tuoi-ban-chieu.test.mjs`
- Modify: `scripts/cloud-sync.sh` (ngay sau dòng `job_run … sync-cloud`)
- Modify: `scripts/cloud-sync-nhip.test.mjs` (mảng `DU`), `scripts/job-exit.test.mjs` (khối `"cloud-sync"`) để nhận bước mới

**Interfaces:**
- Consumes: `lam_tuoi_ban_chieu()`, `danh_ba_chieu_phien` (Việc 1).
- Produces: `lamTuoiNeuCu({ client, neuCuGiay, log = console.log }) → Promise<{ ket: "chua-175" | "con-non" | "dang-chay" | "da-lam-tuoi", tuoiGiay?: number, soDong?: object, giay?: number }>`; CLI `node pipeline/lam-tuoi-ban-chieu.mjs --neu-cu <giây>` đặt `statement_timeout = '30min'`, mỗi kết cục in đúng một dòng: `lam-tuoi-ban-chieu: bỏ qua — máy thu chưa áp db/migrations/175` · `… còn non (<giờ> giờ < <ngưỡng> giờ)` · `… đang có lượt làm tươi khác` · `… xong <giây> s · registry_units <n> · …`; ba kết cục đầu thoát 0, lỗi khác thoát 1.

- [ ] **Bước 1: Viết test hỏng** — `pipeline/lam-tuoi-ban-chieu.test.mjs` (DB lượt `oneinvest_suite_dn4l`; ca shell thì chép NGUYÊN `scripts/cloud-sync.sh` + `scripts/lib/job-step.sh` vào cây tạm như `cloud-sync-nhip.test.mjs`, `node` giả ghi nhãn bước, `FAIL_STEPS` chọn bước hỏng):
  - `DN8-AC-4/chua-175`: DB lượt chưa áp 175 → `ket = "chua-175"`, CLI thoát 0, đúng một dòng chứa `chưa áp db/migrations/175`.
  - `DN8-AC-4/con-non`: sau `apDanhBaCloud(DB, { khoa })`, `--neu-cu 72000` → `con-non`, `lam_luc` không đổi.
  - `DN8-AC-4/da-cu`: `UPDATE danh_ba_chieu_phien SET lam_luc = now() - interval '21 hours'` → `da-lam-tuoi`, `lam_luc` mới > cũ, dòng in có `registry_units`.
  - `DN8-AC-4/dang-chay`: phiên khác giữ khoá tư vấn → `dang-chay`, thoát 0.
  - `DN8-AC-4/loi-khong-hong-ma`: `FAIL_STEPS=lam-tuoi-ban-chieu:1` → tác vụ thoát 0; stderr có `JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu mã 1`.
  - `DN8-AC-4/sync-hong-van-hong`: `FAIL_STEPS=sync-cloud:1` → tác vụ thoát 1; bước làm tươi vẫn được gọi.
  - `DN8-AC-4/thu-tu-job`: đọc tĩnh `scripts/cloud-sync.sh`: dòng chứa `lam-tuoi-ban-chieu.mjs` đứng sau dòng `job_run` của `sync-cloud`, mang `${CLOUD_SYNC_CHIEU_TUOI_GIAY:-72000}`, và không nằm trong lời gọi `job_run`.
  - `DN8-AC-4/do-job-run`: chiều đỏ — bản chép đột biến gói bước làm tươi vào `job_run` → ca `loi-khong-hong-ma` trên bản ấy thấy tác vụ thoát 1 (test khẳng định đỏ đúng mã 1).

- [ ] **Bước 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_dn4l --chay node --test --test-concurrency=1 pipeline/lam-tuoi-ban-chieu.test.mjs`. Kỳ vọng: đỏ vì tệp CLI chưa có.

- [ ] **Bước 3: Viết `lam-tuoi-ban-chieu.mjs`** (mượn `pg` từ `app/` như `ap-danh-ba-cloud.mjs`; `DATABASE_URL` như các bước khác của `cloud-sync.sh`). Mã lỗi Postgres của khoá tư vấn: nhận bằng chữ `đang có lượt làm tươi khác` trong thông điệp.

- [ ] **Bước 4: Sửa `scripts/cloud-sync.sh`** — ngay sau `job_run` của `sync-cloud`:
  ```bash
  node "$ROOT/pipeline/lam-tuoi-ban-chieu.mjs" --neu-cu "${CLOUD_SYNC_CHIEU_TUOI_GIAY:-72000}" || echo "JOB WARN [cloud-sync] bước lam-tuoi-ban-chieu mã $?" >&2
  ```
  (đường `node`/`ROOT` theo đúng cách các dòng kề bên gọi). Cập nhật `DU` của `cloud-sync-nhip.test.mjs` và khối `"cloud-sync"` của `job-exit.test.mjs` để chúng thấy lời gọi `lam-tuoi-ban-chieu` mà không đòi dòng `JOB STEP` cho nó.

- [ ] **Bước 5: Chạy lại, thấy xanh** — lệnh Bước 2, rồi `node --test scripts/cloud-sync-nhip.test.mjs scripts/job-exit.test.mjs scripts/cloud-sync-do.test.mjs` (thuần, không DB). Kỳ vọng: tất cả PASS.

- [ ] **Bước 6: Commit** — `feat(pipeline): DN8 sửa đồng bộ danh bạ — làm tươi bản chiếu theo tuổi trong cloud-sync (danh-ba-len-cloud-sua-dong-bo)`

### Việc 3: sync-cloud xét trạng thái bản chiếu và soát cột tầng

Phục vụ E3, E5 (AC-3, AC-5). `independent: false` (cần Việc 1; không chạm tệp của Việc 2).

**Files:**
- Modify: `pipeline/sync-cloud.mjs` (`banChieuVangMayThu` → `trangThaiBanChieu`, nơi gọi trước pha đọc, `soatBanChieu`)
- Modify: `pipeline/sync-cloud-danh-ba.test.mjs`

**Interfaces:**
- Consumes: `danh_ba_chieu_phien`, `BAN_CHIEU_MOI` (đã có).
- Produces:
  - `trangThaiBanChieu(local) → Promise<{ kieu: "vang" | "view" | "chua-lam-tuoi" | "rong" | "tuoi", lamLuc: Date | null, tuoiGiay: number | null }>` — một trạng thái chung cho cả bốn bảng (đọc `relkind` của `registry_units` và dòng phiên; `rong` khi `so_dong->>'registry_units' = '0'`).
  - `TUOI_CANH_BAO_GIAY = 172800`.
  - Dòng nhật ký, mỗi kiểu đúng một dòng: `bỏ qua bốn bảng chiếu — máy thu chưa áp db/migrations/175 (view chiếu tính lúc đọc quá trần)` · `bỏ qua bốn bảng chiếu — bản chiếu chưa làm tươi` · `bỏ qua bốn bảng chiếu — bản chiếu rỗng` · khi `tuoi` và `tuoiGiay > TUOI_CANH_BAO_GIAY`: `cảnh báo: bản chiếu cũ <giờ> giờ`. Kiểu `vang` giữ dòng cũ của DN4.
  - `soatBanChieu(local, fill)` (chữ ký giữ nguyên): tập so thêm dạng bỏ tiền tố `du_an/`; ở `registry_units.floor` miễn mã khớp `^[0-9]+$` có độ dài ≤ N, `N = length(max(floor::numeric)::text)` trên các `floor ~ '^[0-9]{1,9}$'` KHÔNG thuộc tập mã sống (truyền tập mã làm tham số mảng). Thông điệp lỗi giữ khuôn DN4: `<bảng>.<cột> <n> dòng`, không giá trị.

- [ ] **Bước 1: Viết test hỏng** — thêm vào `pipeline/sync-cloud-danh-ba.test.mjs` (cloud giả sẵn có; lược đồ phủ `dungPhu` dựng bảng và bảng phiên):
  - `DN8-AC-3/view-chua-175`: phủ có bốn đối tượng là VIEW → nhật ký có đúng một dòng `chưa áp db/migrations/175`, kế hoạch tráo không có `registry_units`, bảng FILL khác vẫn tráo.
  - `DN8-AC-3/chua-lam-tuoi`: bảng, phiên rỗng → một dòng `chưa làm tươi`, không tráo bốn bảng.
  - `DN8-AC-3/da-lam-tuoi`: phiên có dòng → số dòng gửi mỗi bảng bằng số dòng máy thu.
  - `DN8-AC-3/chieu-cu`: `lam_luc` lùi 49 giờ → thêm đúng một dòng `bản chiếu cũ`.
  - `DN8-RF/chieu-rong` (Review Focus 4): phiên ghi `registry_units: 0` → một dòng `bản chiếu rỗng`, không tráo.
  - `DN8-AC-3/do-relkind`: chiều đỏ — gọi bản kiểm bỏ nhánh `view` → kế hoạch có `registry_units` (test khẳng định).
  - `DN8-AC-5/tang-so-ngan`: fixture tầng số lớn nhất 45 (N = 2); `floor` = một mã dự án sống toàn chữ số 2 chữ số → soát qua.
  - `DN8-AC-5/tang-so-dai`: cấy mã dự án số 4 chữ số vào `floor` → `PhaseError` pha `ban-chieu` nêu `registry_units.floor 1 dòng`; N tính ra vẫn là 2 (Review Focus 1).
  - `DN8-AC-5/tang-ma-chu`: cấy mã căn sống có chữ cái vào `floor` → chặn.
  - `DN8-AC-5/ma-du-an-tran`: mã dự án bỏ `du_an/` ở `building_name` và ở `name` → chặn, nêu đúng bảng.cột.
  - `DN8-AC-5/do-mien`: hai chiều đỏ trên cùng fixture — miễn mọi mã số → `tang-so-dai` qua (sai); bỏ hẳn miễn → `tang-so-ngan` chặn (sai). Test khẳng định cả hai lệch.
  - Mọi ca: thông điệp không chứa giá trị cấy (`assert.doesNotMatch`).

- [ ] **Bước 2: Chạy, thấy đỏ** — `bash db/db-thu.sh oneinvest_suite_dn4s --chay node --test --test-concurrency=1 pipeline/sync-cloud-danh-ba.test.mjs`. Kỳ vọng: ca DN8 đỏ, ca DN4 cũ còn xanh.

- [ ] **Bước 3: Sửa `sync-cloud.mjs`** theo Interfaces. Đường đọc của sync vẫn là `search_path` sẵn có (ca phủ đọc lược đồ phủ trước `public`).

- [ ] **Bước 4: Chạy lại, thấy xanh** — lệnh Bước 2; mọi ca DN4 và DN8 PASS. Thêm `node --check pipeline/sync-cloud.mjs`.

- [ ] **Bước 5: Commit** — `fix(pipeline): DN8 sửa đồng bộ danh bạ — sync xét trạng thái bản chiếu, soát cột tầng miễn hẹp (danh-ba-len-cloud-sua-dong-bo)`

### Việc 4: Giữ xanh các bộ DN4 sau 175

Phục vụ E7, E8, E9 (AC-7). `independent: false` (cần Việc 1).

**Files:**
- Modify: `pipeline/tests/danh-ba-len-cloud.itest.mjs` (gọi `apDanhBaCloud(DB_URL, { khoa: KHOA })`)
- Modify: `pipeline/scripts/dem-danh-ba-cloud.mjs` (đếm trên bảng sau khi làm tươi bằng khoá thử nó đã sinh)
- Modify: `pipeline/scripts/ap-danh-ba-cloud-db.mjs` (nhận `DANH_BA_HMAC_KEY` nếu có thì làm tươi)
- Modify: `data-api/test/ban-chieu-db.ts` (`datKhoaThu`/`dungDbBanChieu`: trước khi chép, `lamTuoiNeuLechKhoa` tương đương — gọi `lam_tuoi_ban_chieu()` khi `to_regprocedure('lam_tuoi_ban_chieu()')` có và `khoa_kiem` khác dấu khoá thử)
- Modify (chỉ khi đỏ): `pipeline/scripts/do-danh-ba-cloud.test.mjs`, `pipeline/scripts/so-route-danh-ba.mjs`
- Không sửa `data-api/db/schema.sql` (bản mẫu giữ view; cloud thật đã là bảng). `scripts/data-api-ten-nguon.test.mjs` chỉ sửa nếu đỏ.

**Interfaces:**
- Consumes: `apDanhBaCloud(url, { khoa })`, `lamTuoiNeuLechKhoa(client, khoa)` (Việc 1). Bên TS không import được `.mjs` của pipeline: chép phép dấu khoá (`createHmac("sha256", khoa).update("dn8-khoa-kiem")` — pgcrypto `hmac(dữ liệu, khoá, kiểu)`: dữ liệu là chuỗi hằng, khoá HMAC là khoá thử) kèm một dòng chú thích trỏ 175.

- [ ] **Bước 1: Chạy bốn bộ trên DB lượt có 175 để thấy chỗ đỏ** — `dn4_view`, `dn4_sync`, `dn4_api`, `dn4_do` (lệnh trong `_acceptance/config.yaml`), và `node --test scripts/data-api-ten-nguon.test.mjs`. Ghi lại ca nào đỏ.
- [ ] **Bước 2: Sửa từng chỗ** theo danh sách Files; không đổi khẳng định của ca DN4 nào — chỉ đổi cách dựng dữ liệu.
- [ ] **Bước 3: Chạy lại cả năm, thấy xanh.** Kỳ vọng: 0 ca đỏ; `dn4_api` không đổi hành vi route.
- [ ] **Bước 4: Commit** — `test(pipeline): DN8 sửa đồng bộ danh bạ — bộ DN4 dựng dữ liệu qua bảng chiếu (danh-ba-len-cloud-sua-dong-bo)`

### Việc 5: Lệnh đo một lượt sync trên bản chép M5

Phục vụ E6 (AC-6). `independent: false` (cần Việc 1, 3).

**Files:**
- Create: `pipeline/scripts/do-sync-ban-chieu.mjs`
- Create: `pipeline/scripts/do-sync-ban-chieu.test.mjs` (thuần, không DB)
- Create: `pipeline/scripts/do-sync-ban-chieu.luot-that.json` — tám lượt sync thật gần nhất trên máy thu: `run_id`, giây `read`, `stage`, `swap`, `tong`, số dòng. Rút một lần bằng đọc `pipeline/logs/cloud-sync.log` của checkout chính (chỉ đọc), không in tên nguồn.
- Modify: `pipeline/scripts/danh-ba-cloud-db.sh` (chế độ `do-sync`)

**Interfaces:**
- Consumes: `apDanhBaCloud(url, { khoa })`, `syncOnce({ local, exec, kho: true, fill, … })` (đã có), `soatBanChieu`.
- Produces:
  - `uocTong({ phaMayThu: { read, so, che, scan, soat }, soDongTheoBang: Record<string, number>, heSo: number, luotThat }) → { tongGiay: number, cloudGiay: number, dat: boolean }` với stage 215 µs/dòng, tráo 88 µs/dòng, cố định 55 s; `dat = tongGiay <= tran`, `tran` mặc định 1500.
  - `heSoMay({ readThatTb: number, readM5CungBang: number }) → number` = `max(1.25, readThatTb / readM5CungBang)`.
  - CLI `node pipeline/scripts/do-sync-ban-chieu.mjs [--tran <giây>]`: in và ghi `_acceptance/danh-ba-len-cloud-sua-dong-bo/evidence/do-sync-m5.txt` các dòng `run-id:`, `may:`, `gio:`, `lam-tuoi: <phút> phút` (phút đo × hệ số máy), số dòng bốn bảng, `kho bộ chặn: 0`, giây từng pha, `he-so-may: <x> (tám lượt: <run_id…>)`, `tong-uoc: <giây> s ≤ 1500`; phút làm tươi > 10 → thêm dòng `ghi Known limits`; quá trần → thoát 1 có chữ `quá trần`.
  - `danh-ba-cloud-db.sh do-sync`: chạy CLI trên `oneinvest_suite_dn4o`, rồi chạy lại `--tran 1` đòi thoát 1 có `quá trần`, in `chiều đỏ đỏ đúng`.

- [ ] **Bước 1: Viết test hỏng** — `do-sync-ban-chieu.test.mjs`: `DN8-AC-6/uoc-tong` (số tay: 1.000.000 dòng → stage 215 s, tráo 88 s, cộng 55 s; pha máy thu 100 s × hệ số 1,25 → tổng 483 s, `dat` true); `DN8-AC-6/he-so-san` (tỉ số 0,9 → 1,25); `DN8-AC-6/qua-tran` (`tran: 1` → `dat` false).
- [ ] **Bước 2: Chạy, thấy đỏ** — `node --test pipeline/scripts/do-sync-ban-chieu.test.mjs`.
- [ ] **Bước 3: Viết CLI, tệp tám lượt, chế độ `do-sync`.** Khoá thử sinh mỗi lượt; không dùng khoá thật; mỗi giá trị in ra chỉ là số.
- [ ] **Bước 4: Chạy lại test thuần, thấy xanh;** `node --check` hai tệp mới; `bash -n pipeline/scripts/danh-ba-cloud-db.sh`.
- [ ] **Bước 5: Commit** — `feat(pipeline): DN8 sửa đồng bộ danh bạ — lệnh đo lượt sync trên bản chép M5 (danh-ba-len-cloud-sua-dong-bo)`
- [ ] **Bước 6: Chạy đo trên M5** (giám sát xếp khe) — `bash pipeline/scripts/danh-ba-cloud-db.sh do-sync`. Kỳ vọng: thoát 0, `tong-uoc ≤ 1500`, `chiều đỏ đỏ đúng`. Commit tệp `evidence/do-sync-m5.txt`. Quá trần thật → DỪNG, báo giám sát (không tự sửa con số).

### Việc 6: Hồ sơ áp mới

Phục vụ E10 (AC-8). `independent: false` (cần số của Việc 5 Bước 6).

**Files:**
- Create: `_acceptance/danh-ba-len-cloud-sua-dong-bo/ap.md`

- [ ] **Bước 1: Viết `ap.md`** — mỗi bước một khối năm mục (lệnh áp · số chạy thử chép đúng dòng của `evidence/do-sync-m5.txt` · sao lưu trước · cách lùi · lệnh kiểm sau): (1) máy thu: khoá HMAC (GUC cấp DB) + 173 + 174 + 175 + `lam_tuoi_ban_chieu()` lần đầu, kiểm `danh_ba_chieu_phien`; (2) soát trước sync thật bằng `node pipeline/sync-cloud.mjs --kho` → `kho bộ chặn: 0`; (3) lượt sync thật đầu tiên. Cách lùi của (1) gỡ đúng đối tượng 175 (hàm, bảng phiên, bốn bảng, bốn view `v_chieu_*`) rồi 174, 173. Câu phân định: hồ sơ này thay `_acceptance/danh-ba-len-cloud/ap.md`; DDL cloud và quyền `sync_swap` đã có từ 16/12, không làm lại. Mỗi bước ghi «cần lời riêng của Mạnh».
- [ ] **Bước 2: Soát** — mọi số chạy thử trong `ap.md` có đúng một dòng khớp trong `evidence/do-sync-m5.txt` (`grep -F` từng số).
- [ ] **Bước 3: Commit** — `docs(acceptance): DN8 sửa đồng bộ danh bạ — hồ sơ áp lại (danh-ba-len-cloud-sua-dong-bo)`

## Thứ tự và chấm

Việc 1 → (Việc 2 ‖ Việc 3 ‖ Việc 4: khác tệp, cùng dựa Việc 1; làm tuần tự trong phiên chính vì mỗi việc cần DB lượt) → Việc 5 → Việc 6. Test chạm DB chạy trên M5 do giám sát xếp; trên Mac mini chỉ test thuần (`node --check`, `node --test` các tệp không DB). Xong Việc 6 → contract `status: implemented` → S4.
