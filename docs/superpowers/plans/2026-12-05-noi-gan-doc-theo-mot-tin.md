# Nơi gắn đọc theo một tin — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Trên máy thu, `offer_registry_link` thành bảng tính sẵn cùng tên, cùng cột với view hôm nay; một lời gọi `getPublicOffer`
từ 14,9 s xuống dưới 300 ms, câu đọc của app, sync-cloud, data-api giữ nguyên.

**Architecture:** Migration mới đổi tên view 148 thành `v_offer_registry_link`, dựng bảng cùng hình, hàm làm tươi ghi chênh lệch
dưới khoá tư vấn. Bước `lam-tuoi-gan-tin` đứng đầu `cloud-sync.sh`, trước `sync-cloud`. Một helper chung cho mọi chỗ đang áp lại
148 (áp 148 lên bảng sẽ lỗi «is not a view»).

**Tech Stack:** PostgreSQL 17 (PL/pgSQL), node 24 `node:test`, `pg`, bash.

**Spec:** `docs/superpowers/specs/2026-12-04-noi-gan-doc-theo-mot-tin-design.md` · hợp đồng `_acceptance/noi-gan-doc-theo-mot-tin/contract.md`.

## Global Constraints

- Không đổi `db/migrations/148_*`, `app/src/lib/offers-public.ts`, `app/src/components/listing/**`,
  `docs/ops/cloud-schema-catchup-*-gan-tin.sql`, câu đọc `offer_registry_link`/`registry_buildings` trong `pipeline/sync-cloud.mjs` (AC-7).
- Số migration xin LL ở đầu S3; tên tệp `NNN_gan_tin_bang_tinh_san.sql`. Migration chạy lại an toàn (test tự áp nó lên DB lượt).
- Tên cố định: bảng `offer_registry_link`, view `v_offer_registry_link`, hàm `lam_tuoi_offer_registry_link() RETURNS TABLE(them int, sua int, xoa int)`.
- Khoá tư vấn: `pg_advisory_xact_lock(hashtext('lam_tuoi_offer_registry_link'))`.
- Chú thích bảng sau mỗi lần làm tươi: `nguồn v_offer_registry_link; làm tươi <ISO UTC>` — tuổi đọc từ đây (AC-4); trần tuổi 30′.
- Probe chạm DB chỉ chạy dưới `db/db-thu.sh`; mọi probe bọc phần chạy trong `main()` có rào `import.meta.url === pathToFileURL(process.argv[1] ?? "").href`.
- Trên Mac mini không chạy gì chạm :5433 khi không giữ s4; E5, E6 chạy ở soát M5.

## Sự thật đo lúc lập kế hoạch (05/12)

- Năm chỗ áp lại 148 vô điều kiện: `pipeline/tests/gan-tin-len-cloud.itest.mjs:29`, `pipeline/tests/gan-tin-ddl.itest.mjs:33`,
  `pipeline/sync-cloud-gan-tin.test.mjs:30`, `pipeline/scripts/gan-tin-db.sh:57`; `nguyen-van-theo-tin.itest.mjs:28` và probe
  `hien-toa-phan-khu-nguyen-van/probes/do-may-thu.mts:37` chỉ áp khi vắng nên không lỗi. Sau khi migration mới vào `oneinvest`, bốn chỗ
  đầu lỗi «"offer_registry_link" is not a view» → phải qua helper ở Task 1.
- `do-gan-tin-cloud.mjs` `viewTuMig` chỉ bóc thân view từ văn bản 148 làm truy vấn con, không tạo quan hệ → không cần đổi (bỏ mục đổi
  tên đích trong thiết kế; dòng sổ `fix` S2).
- Grep AC-10 hôm nay: app `che-ten-cho-doc-app`, `s03-len-cong`, `tin-rao-doi-chieu`, `tin-rao-doi-chieu-mot-anh`; pipeline
  `gan-tin-len-cloud`. `nguyen-van-theo-tin` không `INSERT INTO` bảng nguồn gắn (dùng dữ liệu bản chép) nên rơi khỏi diện grep — vẫn
  gọi làm tươi theo AC-8 (E11).
- App test chạy bằng `node --test` qua tsx (lệnh `test` của `app/package.json`), không phải vitest.

## Review Focus

1. Áp lại 148 (hay bản đột biến `VT1_MIG_148`) lên DB đã có bảng → helper phải đổi đích sang `v_offer_registry_link`, không lỗi, và
   phá thử vẫn chạm đúng view mà bảng làm tươi từ đó.
2. Dòng có cột NULL: so khớp bảng–view bằng `IS NOT DISTINCT FROM` theo cả dòng, không bằng `=` (NULL làm dòng «khác» mãi, mỗi lần làm
   tươi xoá rồi chèn lại → `them/sua/xoa` ≠ 0 khi không đổi gì).
3. Hàm gọi trong một giao dịch ngoài (`BEGIN … pg_sleep … COMMIT`): bảng tạm phải `ON COMMIT DROP` và tên không đụng lần gọi thứ hai
   trong cùng phiên.
4. DB lượt chép trước khi migration vào `oneinvest`: test tự áp migration mới qua helper; app test không áp migration — gọi làm tươi
   có điều kiện (hàm vắng → bỏ qua).
5. `cloud-sync.sh` chạy dưới launchd với `set -u`/`job_run`: bước mới không được làm hỏng biến hay mã thoát của các bước sau.

---

### Task 1: migration + helper + ca NG1-AC-1/2/3/9 + tờ áp (E1, E2, E3, E12) — independent: false

**Files:** Create `db/migrations/NNN_gan_tin_bang_tinh_san.sql`, `pipeline/lib/gan-tin-tinh-san.mjs`,
`pipeline/tests/gan-tin-bang-tinh-san.itest.mjs`, `_acceptance/noi-gan-doc-theo-mot-tin/ap.md`, `_acceptance/noi-gan-doc-theo-mot-tin/lui.sql`.

**Interfaces — Produces:**
- `MIG_MOI: string` (đường tệp migration mới, rút bằng glob `*_gan_tin_bang_tinh_san.sql` — đổi số không phải sửa helper).
- `apGanTin(client, { mig148Sql?: string }): Promise<void>` — `offer_registry_link` vắng hay là view → áp `mig148Sql` (mặc định tệp 148)
  rồi migration mới; đã là bảng → áp `mig148Sql` sau khi thay `VIEW offer_registry_link` bằng `VIEW v_offer_registry_link`, rồi
  migration mới (idempotent), rồi làm tươi.
- `lamTuoiNeuCo(client): Promise<{them:number,sua:number,xoa:number} | null>` — hàm vắng → `null`.
- `tuoiPhut(client): Promise<number | null>` — đọc giờ trong chú thích bảng.

- [x] Viết ca đỏ trước trong `gan-tin-bang-tinh-san.itest.mjs` (DB lượt, `before` gọi `apGanTin`, mỗi ca trong `BEGIN … ROLLBACK` trừ ca đồng thời):
  - `NG1-AC-1 bảng có khoá chính và cột trùng view`: relkind `'r'`; `pg_constraint` có PK đúng `(offer_id)` — thiếu thì «thiếu khoá chính
    offer_id»; danh sách `(attname, format_type, attnum)` hai bên bằng nhau — lệch thì nêu tên cột; `pg_get_viewdef('v_offer_registry_link')`
    bằng viewdef của view dựng từ thân 148 trong lược đồ phụ `ng1_goc` của lượt; hàm tồn tại; `git diff origin/main -- db/migrations/148_*` rỗng.
  - `NG1-AC-2/*` trên fixture chín ô của `gan-tin-len-cloud` (tái dùng vật nền `before` của tệp ấy bằng cách chép hàm dựng — không import tệp test):
    sau làm tươi EXCEPT hai chiều = 0; cấy thêm/sửa/gỡ một `field_assertions` (rule_id thật) và cho một tin nghỉ → trước làm tươi lệch đúng
    các `offer_id` ấy, sau làm tươi 0; hàm trả `(them, sua, xoa)` bằng số đã cấy; gọi lại trả `(0,0,0)`; in `n_dead_tup` sau 3 lần gọi.
  - `NG1-AC-3/*`: hai `pg.Client`; A: `BEGIN; SELECT lam_tuoi_offer_registry_link(); SELECT pg_sleep(3); COMMIT` sau một đổi đầu vào;
    B đọc `count(*)` và một `offer_id` trong lúc A ngủ: số dòng cũ, chờ < 1 s; hai lần làm tươi đồng thời cùng xong, bảng = view.
    Phá thử: `CREATE OR REPLACE` hàm thật bằng bản `TRUNCATE` (trong giao dịch riêng, lùi sau ca) → B chờ > 1 s, ca nêu «đọc bị chặn».
  - `NG1-AC-9/*`: `ap.md` có năm tiêu đề «Lệnh áp», «Số chạy thử», «Sao lưu trước», «Cách lùi», «Lệnh kiểm sau»; mục lệnh áp có bốn mốc
    «áp migration» → «làm tươi lần đầu» → «lệnh kiểm sau» → «cloud-sync kế» đúng thứ tự vị trí; bản chép bỏ một tiêu đề → nêu tên mục.
    Áp `lui.sql`: relkind `'v'`, viewdef = thân 148, hàm vắng; áp lại migration: bảng = view.
- [ ] Chạy `config:executors.script.ng1_bang` (dưới s4 hay soát M5) → đỏ vì chưa có migration. — dời sang lượt chấm S4 trên M5 (máy này không chạy test chạm DB khi không giữ s4).
- [x] Viết migration, thứ tự: khối `DO` đổi tên khi relkind `'v'`; `CREATE TABLE IF NOT EXISTS offer_registry_link (LIKE v_offer_registry_link)`;
  khối `DO` thêm `PRIMARY KEY (offer_id)` khi chưa có; `CREATE OR REPLACE FUNCTION lam_tuoi_offer_registry_link()` (khoá tư vấn;
  bảng tạm `ON COMMIT DROP` từ view; `DELETE` dòng của bảng không có dòng trùng nguyên dòng trong tạm; `INSERT` dòng của tạm không có dòng
  trùng trong bảng; `sua` = số `offer_id` có ở cả hai tập; `them`/`xoa` = phần còn lại; `EXECUTE format('COMMENT ON TABLE …')` với giờ);
  `SELECT * FROM lam_tuoi_offer_registry_link()`. Viết `lui.sql` (DROP FUNCTION, DROP TABLE, đổi tên view về) và `ap.md` năm mục theo thiết kế.
- [ ] Chạy lại `ng1_bang` → xanh. Commit. — dời sang lượt chấm S4 trên M5 (máy này không chạy test chạm DB khi không giữ s4).

### Task 2: bước làm tươi trong cloud-sync (E4) — independent: false (cần hàm của Task 1)

**Files:** Create `pipeline/lam-tuoi-gan-tin.mjs`, `pipeline/lam-tuoi-gan-tin.test.mjs`; Modify `scripts/cloud-sync.sh` (một dòng trước dòng 15).

**Interfaces — Consumes:** `lamTuoiNeuCo`, `tuoiPhut`, `apGanTin` từ Task 1.

- [x] Ca đỏ `NG1-AC-4/*` trong `lam-tuoi-gan-tin.test.mjs`: dòng `job_run cloud-sync lam-tuoi-gan-tin` đứng trước `job_run cloud-sync sync-cloud`
  (đọc tệp thật; bản chép đảo hai dòng → «làm tươi sau sync-cloud»); DB lượt chưa có hàm (lược đồ phụ không có hàm, hay trước `apGanTin`)
  → đúng một dòng chứa «bỏ qua», thoát 0; có hàm → in `them/sua/xoa`, thoát 0; `SELECT * FROM lam_tuoi_offer_registry_link()` trực tiếp trả
  ba cột; `DATABASE_URL` hỏng → thoát ≠ 0; chạy `cloud-sync.sh` với `job_run` giả (biến môi trường trỏ tệp hàm giả ghi thứ tự) và bước làm
  tươi giả thoát 1 → `sync-cloud` vẫn được gọi; `--tuoi` in số phút, cấy chú thích giờ cũ 31′ → thoát 1.
- [x] Viết `lam-tuoi-gan-tin.mjs`: không cờ → làm tươi, in một dòng `lam-tuoi-gan-tin: them N · sua N · xoa N · <giây> s`; hàm vắng →
  `lam-tuoi-gan-tin: bỏ qua — chưa áp migration NNN`; `--tuoi` → in phút, thoát 1 khi > 30. Thêm dòng
  `job_run cloud-sync lam-tuoi-gan-tin node "$ROOT/pipeline/lam-tuoi-gan-tin.mjs"` trước dòng sync-cloud; nếu `cloud-sync.sh` không cho
  thay `job_run` từ ngoài thì thêm đúng một biến `JOB_STEP_SH` (mặc định đường cũ) cho test.
- [ ] Chạy `config:executors.script.ng1_lam_tuoi` → xanh. Commit. — dời sang lượt chấm S4 trên M5 (máy này không chạy test chạm DB khi không giữ s4).

### Task 3: người đọc tên cũ và DB lượt (E8–E11, E13 phần test, E14 phần dựng) — independent: false

**Files:** Modify `pipeline/tests/gan-tin-len-cloud.itest.mjs`, `pipeline/tests/gan-tin-ddl.itest.mjs`, `pipeline/sync-cloud-gan-tin.test.mjs`,
`pipeline/tests/nguyen-van-theo-tin.itest.mjs`, `pipeline/scripts/gan-tin-db.sh`, `db/db-thu.sh`, bốn app test của AC-10;
Create `app/tests/helpers/lam-tuoi-gan-tin.ts` (`lamTuoiNeuCo(pool): Promise<void>` — gọi hàm khi có).

- [x] Bốn tệp pipeline: thay `c.query(MIG148)` bằng `apGanTin(c, { mig148Sql })` (giữ `VT1_MIG_148` cho phá thử); test nào cấy đầu vào rồi
  đọc link thì gọi `lamTuoiNeuCo(c)` ngay trước câu đọc. `gan-tin-db.sh`: áp 148 chỉ khi relkind ≠ `'r'`, rồi áp migration mới, rồi
  `SELECT * FROM lam_tuoi_offer_registry_link()` trước `do-gan-tin-cloud.mjs`.
- [x] Bốn app test AC-10: `before` gọi `lamTuoiNeuCo` sau bước cấy.
- [x] `db/db-thu.sh` (lối dựng bằng pg_dump, cũng là lối `dung_mau`): sau khi chép xong, gọi làm tươi khi hàm có (một dòng psql có điều
  kiện). `--chay-trong` không đổi: migration tự làm tươi lần đầu.
- [ ] Chạy `vt1_view`, `vt1_ddl`, `vt1_sync`, `pl37_db` → bốn xanh. Commit. — dời sang lượt chấm S4 trên M5 (máy này không chạy test chạm DB khi không giữ s4).

### Task 4: probe E5, E6, E7, E13, E14 — independent: true

**Files:** Create `_acceptance/noi-gan-doc-theo-mot-tin/probes/{khong-doi.mjs,test-cay-gan.mjs,dung-db.sh,may-thu.sh,may-thu.mjs}`.

- [x] `khong-doi.mjs` (E7): diff tên tệp so `origin/main...HEAD` không chứa bốn vùng cấm; dòng nhắc `offer_registry_link|registry_buildings`
  của `pipeline/sync-cloud.mjs` giống hệt `origin/main`; `--thu-pha` giả một dòng `app/src/lib/offers-public.ts` → thoát 1 nêu tên tệp.
- [x] `test-cay-gan.mjs` (E13): rút danh sách bằng `git grep -l` theo luật AC-10 rồi lọc tệp đọc `getPublicOffer|offer_registry_link|listing/\[id\]`;
  in danh sách + số; in `current_database()` của `DATABASE_URL`, khác `oneinvest`; áp migration mới qua `apGanTin`; mỗi tệp phải có
  `lam_tuoi_offer_registry_link|lamTuoiNeuCo`, thiếu → nêu tên, thoát 1; chạy từng tệp bằng runner của module (app: lệnh trong
  `app/package.json` cho đúng tệp; pipeline: `node --test`). `--thu-pha` dùng bản chép một tệp đã gỡ lời gọi → nêu tên tệp.
- [x] `dung-db.sh` (E14): ba ca — `db-thu.sh oneinvest_suite_ng1d --chay`, `--chay-trong`, và DB chép bằng dump chưa có migration rồi áp —
  mỗi ca in relkind, đếm bảng/view, EXCEPT hai chiều = 0; phá thử ca (1): cấy một đổi đầu vào trên DB lượt rồi đếm khi chưa làm tươi → nêu số dòng lệch.
- [x] `may-thu.sh mot-tin|ca-tap` + `may-thu.mjs` (E5, E6): bản chép dùng một lần theo khuôn `gan-tin-db.sh` (nguồn theo vai máy), `apGanTin`,
  in giờ áp và lần làm tươi đầu (≤ 60 s). `mot-tin`: rút câu `postAndRegistryNames` từ `offers-public.ts` lúc chạy; mẫu mọi tin có
  `building_key` + ngẫu nhiên hạt giống 20261204 (≥ 1.000); max < 300 ms, in p50/p95/max; tên toà/phân khu trùng câu đổi sang `v_`;
  đọc trọn hai đường in thời gian và số dòng; chạy `do-gan-tin-cloud.mjs --chi-may-thu --doi-chieu`. `ca-tap`: gọi `getPublicOffer` cho mọi
  tin công khai, trần 5 s mỗi lời gọi; tổng ≤ 45′, p95 ≤ 300 ms, ca hết giờ ghi «hạ tầng» và chạy lại một lần; vượt → «lật: bảng hoá
  registry_buildings», thoát 1. Xoá bản chép ở `trap EXIT`.
- [x] Chạy E7 và mọi `--thu-pha` không chạm DB trên máy này; E5, E6, E13, E14 ở lượt chấm (s4 hay M5). Dòng sổ `fix` S2 (bỏ đổi `viewTuMig`;
  thêm helper cho năm chỗ áp 148). Contract `status: implemented`. Commit, đẩy.
