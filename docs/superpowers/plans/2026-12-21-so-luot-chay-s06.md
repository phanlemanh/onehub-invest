# BT5 sổ lượt chạy S06 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mỗi bước của mỗi lượt S06 thành một dòng trong DB máy thu, để hỏi «lượt nào hỏng, ở bước nào» bằng một câu truy vấn.

**Architecture:** Migration 178 dựng hai bảng và một view. Bộ nạp `pipeline/so-luot-chay/` đọc trọn tệp log của job, tách dòng `JOB STEP`, chèn
trong một giao dịch; khoá theo nội dung dòng nên nạp lại không sinh trùng. Không job nào đổi. Lịch chạy là tệp mẫu, vòng này không cài.

**Tech Stack:** Node 24 `.mjs`, `pg`, PostgreSQL 17, bash 3.2, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-21-so-luot-chay-s06-design.md` · hợp đồng và phép đo ở `_acceptance/so-luot-chay-s06/`.

## Global Constraints

- Số migration là **178** (sổ số cấp; 176 và 177 đã có nhánh khác giữ).
- Không đổi tệp nào dưới `scripts/`, `collector/`, `pipeline/cron/`.
- Bộ nạp chỉ mở log để đọc; không đổi nội dung hay mtime của log.
- Hai ô giờ của dòng cũ (không `luc`) để trống; không bao giờ trống một nửa.
- Mã thoát: 0 bình thường · 1 lỗi khác, gồm DB không nối được · 2 log vắng hoặc chưa áp migration · 3 có dòng lỗi MỚI.
- **Điều kiện mở Task 2:** ZC29 đã vào `main` và nhánh này đã lấy main. `job-step.sh` trước ZC29 chưa in `luc` nên E2, E3, E6 không thể xanh; gộp
  thẳng nhánh ZC29 chưa vào main thì E11 đỏ oan. Task 1 làm được trước.
- Test DB gọi `chotDbThu({ ten: "so-luot-chay.test", khiThieu: "bo-qua" })` trước mọi kết nối: CI không có `DATABASE_URL` nên thiếu cờ là CI đỏ. Phép đo của
  hồ sơ chạy dưới `db/db-thu.sh --chay-trong`; `npm test` của pipeline chạy cùng tệp dưới `--chay`, nên mọi ca chỉ ghi trong schema riêng của nó. Trên Mac
  mini phải giữ khoá `s4`; không thì chạy trên M5.
- `nap.mjs` không có `DATABASE_URL` thì thoát 1, không rơi về DB máy thu; chỉ `chay.sh` đặt giá trị mặc định. Mọi tiến trình con trong test nhận
  `DATABASE_URL` tường minh, kể cả `chay.sh`.
- Bản sao để phá nằm trong thư mục tạm, có symlink `node_modules` về `pipeline/node_modules`.
- Mỗi ca chiều đỏ phá một BẢN SAO trong thư mục tạm, không bao giờ phá tệp của kho.
- Kho công khai: chỉ mã `S06`, không tên nguồn thật ngoài tên job đã có trong kho.
- Commit theo Conventional Commits, kèm `(so-luot-chay-s06)`.

## Review Focus

1. Log có dấu tiếng Việt và byte hỏng: vị trí `log_offset` phải tính bằng byte, dòng hỏng mã hoá không làm lượt nạp ném lỗi → Task 2.
2. Tệp bọc thêm bước ở vòng sau: các lượt cũ đã `ok` phải giữ `ok`, vì `steps_expected` ghi theo lúc nạp → Task 4.
3. Hai lượt không có giờ ở cùng vị trí byte của hai tệp log (log bị thay): không được nhập làm một → Task 5.
4. Job khác có tên bắt đầu giống (`chotot-daily-2`): không vào sổ của `chotot-daily` → Task 2.
5. DB không nối được: thoát 1, nói rõ, không giả thành «chưa áp 178» và không in chuỗi kết nối → Task 5.

## Tệp và trách nhiệm

| Tệp | Việc |
|---|---|
| `db/migrations/178_so_luot_chay.sql` | hai bảng, một view |
| `pipeline/so-luot-chay/job.mjs` | khai job: tên, mã nguồn, log, chuỗi bước |
| `pipeline/so-luot-chay/doc.mjs` | hàm thuần: byte của log → dòng đã tách |
| `pipeline/so-luot-chay/gom.mjs` | hàm thuần: gán `run_key` cho các dòng mới |
| `pipeline/so-luot-chay/kiem.mjs` | phép đếm phía log, độc lập với `doc.mjs` |
| `pipeline/so-luot-chay/nap.mjs` | dòng lệnh: nạp, `--thu`, `--kiem`, `--log` |
| `pipeline/so-luot-chay/chay.sh`, `com.oneinvest.so-luot-chay.plist` | lượt chạy theo lịch, tệp mẫu lịch |
| `pipeline/scripts/so-luot-chay-thuan.test.mjs` | ca không DB, CI chạy |
| `pipeline/scripts/so-luot-chay.test.mjs` | ca có DB |
| `_acceptance/so-luot-chay-s06/probes/diff-vong.mjs`, `diff-vong.json`, `ap-may-thu.md` | phép đo «job không đổi», hồ sơ áp |

Thứ tự 1 → 6, không task nào chạy song song: mỗi task dùng tên của task trước.

---

### Task 1: Hai bảng và view

**Phục vụ:** E1 (AC-1), phần view của E6 (AC-5). `independent: false`

**Files:** Create `db/migrations/178_so_luot_chay.sql`, `pipeline/scripts/so-luot-chay.test.mjs`. Modify `pipeline/test-nua.json` (một dòng),
`_acceptance/config.yaml` (khoá `executors.test.slc_db`).

**Interfaces — Produces:**

- `job_step_runs(id bigint identity PK, job text, source_code text NULL, step text, step_no int NULL, steps_expected int, exit_code int,
  duration_seconds int, fast_run boolean, started_at timestamptz NULL, ended_at timestamptz NULL, run_key text, log_file text,
  log_offset bigint, line_hash text, repeat_no int, loaded_at timestamptz DEFAULT now())`
- Ràng buộc `job_step_runs_line_key UNIQUE (job, line_hash, repeat_no)` · `job_step_runs_times_check CHECK ((started_at IS NULL) = (ended_at IS NULL))` ·
  `job_step_runs_source_check CHECK (source_code ~ '^S[0-9]{2}$')`
- `job_step_rejects(id, job, log_file, line_head text, line_hash, repeat_no, first_seen_at)`, `job_step_rejects_line_key` cùng ba cột khoá
- View `job_runs(job, source_code, run_key, started_at, ended_at, steps_seen, steps_expected, status, failed_step, failed_exit_code, last_step)`
- Trong tệp test: `schemaRieng(ten)` trả `{ client, url, dong() }`. Mỗi ca một schema riêng với `search_path` CHỈ có schema ấy (không `public`), `url` mang
  `?options=-c%20search_path%3D<schema>` để truyền cho tiến trình con. Nhờ vậy ca «chưa áp» thật sự không thấy bảng, dù cụm đã áp 178 vào `public`.

- [ ] **Bước 1: viết ca `SLC-AC-1`.** Khẳng định: ba danh sách cột ở trên bằng `information_schema.columns` của schema; chèn 3 dòng, áp lại tệp, băm nội
  dung bảng không đổi; dòng chỉ có `ended_at`, dòng chỉ có `started_at` bị từ chối với `err.constraint === 'job_step_runs_times_check'`; dòng đủ hai giờ
  và dòng trống cả hai được nhận; `FILL` của `pipeline/sync-cloud.mjs` không chứa ba tên. Chiều đỏ: bản sao migration bỏ `job_step_runs_times_check` →
  thông điệp «SLC-AC-1 giờ trống một nửa lọt vào sổ». Vế «khối lùi» thêm ở Task 6, khi có `ap-may-thu.md`.
- [ ] **Bước 2: chạy, thấy đỏ** vì thiếu tệp 178:
  `bash db/db-thu.sh oneinvest_suite_slc --chay-trong node --test --test-concurrency=1 pipeline/scripts/so-luot-chay.test.mjs`
- [ ] **Bước 3: viết migration** bằng skill `new-migration`, `IF NOT EXISTS` và `CREATE OR REPLACE VIEW`. Tên bảng không kèm `public.`. Trạng thái của view,
  xét theo đúng thứ tự này trên các dòng cùng `(job, run_key)`:

```sql
CASE WHEN bool_or(exit_code <> 0) THEN 'failed'
     WHEN count(DISTINCT step_no) >= (array_agg(steps_expected ORDER BY id))[1] THEN 'ok'
     WHEN max(id) < (SELECT max(m.id) FROM job_step_runs m WHERE m.job = r.job)
       OR max(ended_at) < now() - interval '2 hours' THEN 'incomplete'
     ELSE 'open' END
```

  Số bước đòi hỏi lấy ở dòng ĐẦU của lượt, nên khai job đổi giữa một lượt không làm lượt ấy thành thiếu bước.
  `failed_step`, `failed_exit_code` lấy dòng hỏng có `id` nhỏ nhất; `last_step` lấy dòng có `id` lớn nhất. Bước lạ (`step_no` trống) không được đếm vào
  `steps_seen`.
- [ ] **Bước 4: chạy lại, xanh.** Thêm `node pipeline/vocab.mjs --lint` thoát 0.
- [ ] **Bước 5: commit** `feat(db): BT5 sổ lượt chạy S06 — migration 178 (so-luot-chay-s06)`

### Task 2: Bộ đọc log và khai job

**Phục vụ:** E2 (AC-2), E8 (AC-7). `independent: false`

**Files:** Create `pipeline/so-luot-chay/job.mjs`, `pipeline/so-luot-chay/doc.mjs`, `pipeline/scripts/so-luot-chay-thuan.test.mjs`. Modify
`pipeline/test-nua.json` (một dòng), `_acceptance/config.yaml` (khoá `slc_thuan`).

**Interfaces — Produces:**

- `JOBS: { job, source, log, steps: string[] }[]`; mục duy nhất: `chotot-daily`, `S06`, `pipeline/logs/chotot.log`, năm bước theo đúng thứ tự
  `transform-chotot`, `transform-media`, `refresh-bait-gap`, `resolve-properties`, `xep-hang-gia`.
- `docLog(buf: Buffer, job: string) → { rows: Row[], rejects: Reject[] }`, với
  `Row = { step, exitCode, seconds, fastRun, startedAt: Date|null, endedAt: Date|null, offset, lineNo, lineHash, repeatNo }` và
  `Reject = { head, offset, lineNo, lineHash, repeatNo }`. `head` là 120 ký tự đầu; `lineHash` là sha256 hex của byte dòng, không gồm `\n`.

- [ ] **Bước 1: viết ca `SLC-AC-2`** đúng E2: log do `job_step` thật sinh (source nguyên `scripts/lib/job-step.sh`, bước mã 0, mã 7, ngủ 2 giây, một bước job
  khác) cộng 5 dòng cũ chép nguyên văn. Thêm ba khẳng định của Review Focus:
  - dòng của `chotot-daily-2` không nằm trong `rows` lẫn `rejects`;
  - `buf.subarray(r.offset, r.offset + độ dài dòng)` bằng đúng dòng ấy, trong một log có chữ tiếng Việt đứng trước;
  - một dòng có byte `0xFF` ở giữa, không chứa `JOB STEP`, không làm `docLog` ném lỗi và không đổi kết quả;
  - `luc 2026-02-30T00:00:00Z` vào `rejects` (Node đổi nó thành 02/03 chứ không báo lỗi).
- [ ] **Bước 2: viết ca `SLC-AC-7`** đúng E8: rút dãy bước từ các dòng `job_run chotot-daily <bước>` của `scripts/chotot-daily.sh`, so `deepEqual` với
  `JOBS[0].steps`; băm và mtime của log trước và sau như nhau; bản sao tệp bọc thêm một bước → «SLC-AC-7 chuỗi bước lệch tệp bọc».
- [ ] **Bước 3: chạy, thấy đỏ:** `node --test pipeline/scripts/so-luot-chay-thuan.test.mjs`
- [ ] **Bước 4: viết `job.mjs`, `doc.mjs`.** Tách dòng trên Buffer theo `0x0A`; bỏ đoạn cuối không có `\n`. Dòng ghim là dòng CHỨA `JOB STEP [<job>]`; khuôn đủ
  neo hai đầu: `^JOB STEP \[<job>\] bước (\S+) mã (\d+) giây (\d+) nhanh ([01])(?: luc (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z))?$`. Không khớp, hoặc `luc` đổi sang Date rồi in lại
  không ra đúng chuỗi cũ → `rejects`; `head` thay byte NUL bằng `\uFFFD` vì Postgres từ chối NUL và cả giao dịch sẽ hỏng ở mọi lượt. `repeatNo` đếm riêng cho từng `lineHash`, từ 1.
- [ ] **Bước 5: thêm chiều đỏ của E2** (bộ đọc bản sao neo đuôi `nhanh [01]$`) → «SLC-AC-2 thiếu dòng có luc». Chạy lại, xanh.
- [ ] **Bước 6: commit** `feat(pipeline): BT5 sổ lượt chạy S06 — bộ đọc dòng JOB STEP (so-luot-chay-s06)`

### Task 3: Nạp vào sổ, nạp lại không trùng

**Phục vụ:** E3 (AC-2), E5 (AC-4). `independent: false`

**Files:** Create `pipeline/so-luot-chay/nap.mjs`, `pipeline/so-luot-chay/gom.mjs`. Modify `pipeline/scripts/so-luot-chay.test.mjs`.

**Interfaces:**

- Consumes: `JOBS`, `docLog`, bảng của Task 1.
- Produces: `ganLuot(moi: Row[], { cuoi: { runKey, stepNo, endedAt } | null, steps, daCo: Set<string> }) → (Row & { runKey, stepNo, stepsExpected })[]`;
  `napJob(client, khai, { log, thu }) → { them, buocLa: string[], loiMoi: Reject[], ma }`; dòng lệnh `node pipeline/so-luot-chay/nap.mjs [--thu] [--kiem] [--log <tệp>]`.

- [ ] **Bước 1: viết ca `SLC-AC-2` qua DB** (E3) và **`SLC-AC-4`** (E5, sáu ô), gọi `nap.mjs` như tiến trình con với `url` của schema.
- [ ] **Bước 2: chạy, thấy đỏ.**
- [ ] **Bước 3: viết `ganLuot`.** Lượt đang mở khởi từ `cuoi` (dòng `id` lớn nhất của job; `stepNo` là số bước lớn nhất đã có trong lượt ấy). Dòng mở lượt mới khi chưa có
  lượt mở; hoặc `stepNo` có giá trị và `<=` số bước gần nhất của lượt; hoặc `startedAt` muộn hơn `endedAt` của dòng trước quá 2 giờ (hai lượt cụt liền nhau
  không được ghép thành một lượt xanh). Bước lạ nối vào lượt đang mở và không đổi số bước gần nhất. `runKey` mới là
  `startedAt` ISO, hoặc `log:<offset>` khi không có giờ; đã có trong `daCo` thì thêm `#2`, `#3`…
- [ ] **Bước 4: viết `napJob`.** Một giao dịch: `pg_advisory_xact_lock(hashtext('so-luot-chay'))` TRƯỚC khi đọc sổ → đọc khoá dòng đã có → lọc dòng mới → `ganLuot` →
  chèn theo thứ tự trong log, `ON CONFLICT DO NOTHING`. `--thu` kết thúc bằng ROLLBACK. Đọc log trước khi mở giao dịch thì lượt sau có thể nạp bản cũ hơn,
  nên đọc log SAU khi giữ khoá. Lối vào dòng lệnh so `realpathSync(process.argv[1])` với đường của module: launchd gọi qua symlink `~/dev/one-invest`, so chuỗi
  thô là thoát 0 im lặng. Ca kiểm: chạy `nap.mjs` qua một symlink tới gốc kho, sổ phải có dòng.
- [ ] **Bước 5: thêm chiều đỏ của E5:** migration bản sao bỏ `job_step_runs_line_key`, bộ nạp bản sao bỏ phép lọc → «SLC-AC-4 nạp lại sinh dòng trùng». Xanh.
- [ ] **Bước 6: commit** `feat(pipeline): BT5 sổ lượt chạy S06 — nạp dòng bước vào sổ (so-luot-chay-s06)`

### Task 4: Câu «lượt nào hỏng ở bước nào»

**Phục vụ:** E6 (AC-5). `independent: false`. **Mục bắt buộc soi khi duyệt kế hoạch:** điều kiện `ok` và ngưỡng 2 giờ.

**Files:** Modify `pipeline/scripts/so-luot-chay.test.mjs`; sửa `178_so_luot_chay.sql` hoặc `gom.mjs` nếu ca đỏ (178 chưa lên main nên còn sửa được).

- [ ] **Bước 1: viết ca `SLC-AC-5`** đúng E6: ma trận chín lượt do `job_run` thật sinh, không sleep. Bảng mong đợi viết trước trong test:

| Lượt | status | failed_step | mã | last_step |
|---|---|---|---|---|
| đủ 5 xanh | `ok` | — | — | bước 5 |
| hỏng bước 1 | `failed` | bước 1 | 7 | bước 5 |
| hỏng bước 4, bước 5 vẫn chạy | `failed` | bước 4 | 7 | bước 5 |
| hỏng bước 2 (3) và 5 (9) | `failed` | bước 2 | 3 | bước 5 |
| hỏng bước 5 | `failed` | bước 5 | 7 | bước 5 |
| cắt sau bước 2 | `incomplete` | — | — | bước 2 |
| đủ 5 xanh | `ok` | — | — | bước 5 |
| mất dòng bước 2 | `incomplete` | — | — | bước 5 |
| dở sau bước 3 | `open` | — | — | bước 3 |

  Câu đo rút nguyên văn từ mục «Đường đo» của `contract.md` → đúng 6 lượt. Lùi `ended_at` của lượt dở: 2 giờ 1 phút → `incomplete`; 1 giờ 59 phút → `open`.
  Nối thêm một lượt → lượt dở thành `incomplete`. Cùng ma trận bằng dòng cũ không giờ → cùng bảng.
- [ ] **Bước 2: thêm ca của Review Focus:** nạp một lượt đủ 5 bước, rồi nạp lượt mới với khai job có 6 bước → lượt cũ vẫn `ok`, lượt mới thiếu bước 6 không `ok`.
- [ ] **Bước 2b: ca hai lượt cụt liền nhau** (bản soát tìm ra): lượt 05:30 bị cắt sau bước 1; lượt 14:00 mất dòng bước 1, bước 2–5 xanh → hai dòng `incomplete`,
  không phải một dòng `ok`. Ca khai đổi 5 → 6 bước giữa một lượt đã nạp dở: lượt ấy đủ 5 bước → `ok`.
- [ ] **Bước 3: thêm hai chiều đỏ:** `gom.mjs` bản sao bỏ hậu tố `#n` → «SLC-AC-5 hai lượt bị nhập làm một»; view bản sao coi có bước cuối là `ok` →
  «SLC-AC-5 lượt thiếu bước hiện xanh».
- [ ] **Bước 4: chạy trọn tệp có DB, xanh. Commit** `test(pipeline): BT5 sổ lượt chạy S06 — trạng thái lượt (so-luot-chay-s06)`

### Task 5: Lỗi nói to, kiểm 100%, log bị cắt

**Phục vụ:** E4 (AC-3), E7 (AC-6), E9 (AC-8). `independent: false`

**Files:** Create `pipeline/so-luot-chay/kiem.mjs`, `chay.sh`, `com.oneinvest.so-luot-chay.plist` (cùng thư mục). Modify `nap.mjs`,
`pipeline/scripts/so-luot-chay.test.mjs`.

**Interfaces — Produces:** `kiem(client, khai, { log }) → { trongLog, trongSo, khongDocDuoc, thieu: string[], ma }`; `kiem.mjs` không nhập `doc.mjs`.

- [ ] **Bước 1: viết ca `SLC-AC-3`** (E4, chín ô), **`SLC-AC-6`** (E7), **`SLC-AC-8`** (E9, năm ô), kèm chiều đỏ và thông điệp ghim ghi ở `evals.yaml`.
- [ ] **Bước 2: thêm hai ca của Review Focus:** `DATABASE_URL` trỏ cổng không ai nghe → thoát 1, in «không nối được DB», không in URL và không có chữ «chưa áp»; hai tệp log
  thay nhau, mỗi tệp một lượt không giờ bắt đầu ở byte 0 và nội dung khác nhau → `job_runs` có hai dòng. Thêm: `chay.sh` gọi qua symlink vẫn nạp; dòng cụt giữa một
  chữ có dấu, và dòng cụt có byte NUL, đều vào `job_step_rejects` một lần và `--kiem` thoát 0.
  Vế cảnh báo của E7: luôn gọi `chayLuot({ thu: true, … })` (lượt không thử gọi `gh` thật) và ghi sẵn tệp trạng thái `{"vach":{"<log>":0}}`, vì lần đầu gặp một
  log bộ cảnh báo đặt vạch ở cuối và bỏ qua dòng cũ.
- [ ] **Bước 3: chạy, thấy đỏ.**
- [ ] **Bước 4: hoàn thiện mã thoát của `nap.mjs`.** Chữ in cố định: «log vắng: <tên tệp>», «chưa áp 178», «dòng <số> không đọc được: <120 ký tự đầu>»,
  «bước lạ: <tên>». Dòng lỗi vào `job_step_rejects` cùng giao dịch; chỉ dòng chèn được ở lượt này mới tính là mới. Nhận biết «chưa áp» bằng
  `to_regclass('job_step_runs')` trống.
- [ ] **Bước 5: viết `kiem.mjs`.** Đọc log bằng `latin1` (giữ nguyên từng byte, để dòng cụt giữa chữ có dấu băm ra đúng khoá trong sổ), tách theo `\n`,
  `includes('JOB STEP [<job>]')`, gom theo băm và số lần; so với hợp của hai bảng. Dòng
  trong sổ mà không còn trong log (log đã cắt) không phải lỗi. In «trong log <n> · trong sổ <m> (<p>%) · không đọc được <k>»; phần
  trăm làm tròn XUỐNG tới một chữ số lẻ (345/346 là 99,7%), chỉ in 100% khi `m = n`; log không có dòng ghim thì
  thoát 1, in «không có dòng JOB STEP nào để so».
- [ ] **Bước 6: viết `chay.sh`** (gốc kho suy từ vị trí tệp; source `scripts/lib/job-step.sh`, `job_step so-luot-chay nap node …/nap.mjs`, thoát đúng mã ấy; đặt `PATH` và `DATABASE_URL` như
  `scripts/chotot-daily.sh`) **và tệp lịch** (nhãn `com.oneinvest.so-luot-chay`, `StartInterval` 900, hai luồng ra `__ROOT__/pipeline/logs/so-luot-chay.log`).
- [ ] **Bước 7: chạy trọn tệp có DB, xanh. Commit** `feat(pipeline): BT5 sổ lượt chạy S06 — báo lỗi, lệnh kiểm, tệp mẫu lịch (so-luot-chay-s06)`

### Task 6: Hồ sơ áp và phép đo «job không đổi»

**Phục vụ:** E10 (AC-9), E11 (AC-7), phần lùi của E1. `independent: false`. **Mục bắt buộc soi khi duyệt kế hoạch:** cách tính sha gốc.

**Files:** Create `_acceptance/so-luot-chay-s06/ap-may-thu.md`, `probes/diff-vong.mjs`, `diff-vong.json`. Modify hai tệp test, `pipeline/CLAUDE.md` (một dòng bảng),
`_acceptance/config.yaml` (khoá `executors.script.slc_diff`).

**Interfaces — Produces:** `diff-vong.mjs --ghi` (ghi `{ goc, cuoi }`), không cờ (chấm), `--con-moi` (JSON còn khớp HEAD), `--doi-chung` (chiều đỏ).

- [ ] **Bước 1: viết `ap-may-thu.md`** đủ năm mục. Điều kiện trước: PR đã gộp, ZC29 đã gộp và có ít nhất một lượt S06 in `luc`. Lệnh áp 178; số chạy thử bằng `--thu`;
  `pg_dump --schema-only` trước khi áp; khối lùi `DROP VIEW job_runs; DROP TABLE job_step_rejects, job_step_runs;`; kiểm sau: nạp rồi `--kiem` in 100%. Cài lịch
  là việc riêng của phiên ZV, cần đường dẫn log và lệnh gỡ. Ghi hai điều: nạp lần đầu TRƯỚC khi tệp bọc S06 thêm bước, không thì các lượt cũ thành thiếu bước; PR
  gộp bằng merge commit (squash làm mất sha của E11). Số chạy thử lấy trên bản chép DB máy thu, ghi nơi đo.
- [ ] **Bước 2: viết ca `SLC-AC-9`** (E10; đọc tệp lịch bằng `python3 -c` với `plistlib`, có sẵn trên macOS lẫn CI) và thêm vế lùi vào `SLC-AC-1`: rút khối lùi từ `ap-may-thu.md`, chạy, ba tên hết, áp lại được.
- [ ] **Bước 3: viết `diff-vong.mjs`.** `--ghi`: `git fetch origin main`, rồi `cuoi` = đầu ra của đúng lệnh
  `git log -1 --format=%H HEAD -- . ':(exclude)_acceptance' ':(exclude)docs' ':(exclude)LO-TRINH.html' ':(exclude)PRODUCT-MAP.md'` (không thêm `--no-merges` hay `--first-parent`:
  hai cờ ấy bỏ sót commit gộp có tự sửa `scripts/`), `goc` = `git merge-base origin/main <cuoi>`; từ chối ghi khi `cuoi` đã nằm trong `origin/main`.
  Lệnh không cờ (lệnh E11 gọi) làm trọn: đòi `goc` là tổ tiên của `cuoi`; `git diff -z --no-renames --name-only <goc> <cuoi>` giữa đúng hai sha, không dùng HEAD
  (`-z` cho tên có dấu, `--no-renames` để thấy tệp bị dời khỏi `scripts/`); danh sách không rỗng và có `db/migrations/178_so_luot_chay.sql`; chạy luôn kho giả và đối chứng của E11;
  sha vắng → thoát 2. Cờ `--con-moi`: tính lại `cuoi` từ HEAD, khác JSON thì thoát 1 «diff-vong.json cũ» — chạy sau mỗi bản sửa mã và ngay trước Cổng Bằng chứng.
- [ ] **Bước 4: chạy cả ba lệnh đo và `--con-moi`, xanh;** `--doi-chung` đỏ «SLC-AC-7 vòng đổi tệp job». Chạy `node --test pipeline/scripts/chia-nua.test.mjs`, xanh.
- [ ] **Bước 5: commit, rồi `diff-vong.mjs --ghi` và commit riêng tệp JSON** `docs(acceptance): BT5 sổ lượt chạy S06 — hồ sơ áp, sha của vòng (so-luot-chay-s06)`

## Bản soát độc lập 21/12

Một phiên sạch ngữ cảnh đọc kế hoạch, dò hai mục thiết kế §8 yêu cầu: 0 lỗi nặng, 8 điểm phải sửa trước khi viết mã, đã sửa vào các task ở trên. Bảng chín lượt của Task 4 đúng cả
chín hàng (mô phỏng). Giới hạn còn lại: một bước lạ bị hỏng đứng ĐẦU lượt sau sẽ bị tính cho lượt trước; CI chặn trước nhờ phép so chuỗi bước (AC-7).

Sau Task 6: lấy main khi giám sát gọi, ghi lại `diff-vong.json`, đặt `implemented`, vào lượt chấm.

## Ngoài kế hoạch

`JOB_BAT` cho `so-luot-chay` (VH5) · cài lịch và áp lên DB máy thu (sau gộp) · `scripts/ranh-gioi/luat.json` (BT6) · các job S06 không in `JOB STEP` (BT6).
