# VH1 Bộ đẩy cảnh báo tới người — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `scripts/canh-bao-day.mjs` chạy mỗi 5′ trên máy thu, đọc log có sẵn, xét bảng điều kiện đóng, và gửi `repository_dispatch` (mở/nhắc/đóng) tới kho riêng tư sau khi soát tầng A.

**Architecture:** Bốn tầng thuần + một tầng gửi. `doc-nguon` đọc tệp → một đối tượng tín hiệu; `dieu-kien` xét tín hiệu → trạng thái từng khoá; `so-viec` so với trạng thái cũ + issue đang mở → danh sách việc; `soan` dựng nội dung từ khuôn; `soat` chặn tầng A; `gui` gọi `gh`. CLI ghép các tầng; harness phát lại log với đồng hồ giả và `gh` giả.

**Tech Stack:** Node ESM `.mjs`, `node:test`, `node:child_process` (`spawnSync` cho `gh`), `pg` mượn từ `app/` (bẫy kỹ thuật 6 của AGENTS.md) chỉ cho `ai_calls`.

**Spec:** `docs/superpowers/specs/2026-11-30-canh-bao-day-toi-nguoi-design.md` + `_acceptance/canh-bao-day-toi-nguoi/contract.md` (AC-1…AC-10) + `evals.yaml` (E1…E10).

## Global Constraints

- Chỉ ĐỌC tệp làn thu (log heartbeat, alerts log, log watchdog, log job, tệp cờ); không ghi, không xoá, không `touch` (AC-9).
- Ra ngoài chỉ bằng `gh` tới kho đã khai, mặc định `phanlemanh/onehub-coord`, kiểm `isPrivate` trước (AC-9). Không import/spawn gì của Zalo, OpenClaw.
- Không viết tên nguồn thật vào mã hay test; tên tệp log mang tên nguồn đọc từ plist `pipeline/cron/*.plist` (StandardErrorPath).
- Giờ heartbeat là UTC (`…000Z`); giờ alerts/watchdog log là `+07:00`. Khung ngày S03 = giờ VN 07:00–21:59.
- Ngưỡng: `s03` heartbeat 30′ ngày / 60′ đêm (mở ở ≥ 30′00″, không ở 29′59″); `facts-cu` > 45′ (mở ở 45′01″); `model-hong` ≥ 20 lời gọi và ≥ 90% lỗi trong 60′ (hồi < 50% trên ≥ 20, hoặc 60′ không lời gọi); `auth-fail-S0x` hồi sau 26 giờ không dòng mới; `l5b-db` mở khi dòng L5b trong 10′ gần nhất, hồi khi dòng `ok … db:ok` mới hơn; nhắc khi đủ 6:00:00 từ lần báo cuối; đóng khi luật hồi thoả hai lượt liền.
- Mã thoát: 0 bình thường · 3 bị soát tầng A chặn · 4 gửi hỏng / kho không riêng tư.
- Test đặt tên tiền tố `VH1-AC-<n> ` (có dấu cách) để khoá `config:executors.test.vh1_*` lọc đúng.
- Chiều đỏ mỗi phép đo mới (MEASURE-BIRTH): cùng fixture, phá vật trong bản sao → đỏ với thông điệp ghim.

## Review Focus

1. Log heartbeat 52 MB: đọc cả tệp mỗi 5′ là chậm — `doc-nguon` đọc ĐUÔI theo byte (mặc định 2 MB, đủ > 60′ dòng) → test trên tệp có 10.000 dòng chỉ đọc phần cuối (Task 2).
2. Tệp log bị xoay/cắt (kích thước < vạch nước cũ): vạch nước JOB FAIL phải đặt lại về 0 thay vì bỏ sót → test ở Task 2.
3. Tệp trạng thái hỏng JSON: không được ném làm chết lượt; coi như trống + WARN, việc khử trùng dựa vào issue đang mở (Task 3).
4. Hai lượt chạy chồng nhau (lượt trước chưa xong): khoá tệp `O_EXCL` cạnh tệp trạng thái; lượt sau thoát 0 với dòng «lượt trước còn chạy» (Task 5).
5. `gh` treo: trần 20 s, SIGKILL, coi như gửi hỏng → thoát 4 (Task 5).

---

### Task 1: Bảng điều kiện và bộ xét (`dieu-kien.mjs`)

**independent: true** · phục vụ E1 (AC-1), một phần E6 (AC-6)

**Files:**
- Create: `scripts/lib/canh-bao/dieu-kien.mjs`
- Test: `scripts/canh-bao-day.test.mjs` (tạo tệp; các task sau nối thêm)

**Interfaces:**
- Produces:
  - `NGUONG` (Object.freeze) với khoá `s03NgayPhut: 30, s03DemPhut: 60, factsPhut: 45, modelCuaSoPhut: 60, modelSanGoi: 20, modelTiLeMo: 0.9, modelTiLeHoi: 0.5, authHoiGio: 26, l5bPhut: 10, nhacGio: 6, hoiLuotLien: 2`.
  - `KHUON_AUTH_FAIL` = `/AUTH FAIL \[(S\d{2})\] (\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z)/`.
  - `laGioNgayVN(dateUtc: Date) -> boolean`.
  - `xet(tinHieu: TinHieu, bayGio: Date, {jobBat: string[]}) -> { do: Map<khoa, {nguon: string|null, tinHieu: string[], reason?: string}>, warn: string[] }` — `khoa` ∈ `s03`, `l5b-db`, `facts-cu`, `model-hong`, `auth-fail-S0x`, `job-fail:<job>`; điều kiện không đỏ thì vắng khỏi `do`.
  - `TinHieu` (JSDoc typedef, Task 2 sinh): `{ heartbeat: {chuoiDownTu: Date|null, upCuoi: Date|null, reason: string|null}, l6: {a: Date|null, b: Date|null, d: Date|null}, coSong: Set<'a'|'b'|'c'>|null, l5b: {canhBaoCuoi: Date|null, dbOkCuoi: Date|null}, factsCuoi: Date|null, authFail: Map<string, Date>, jobFail: Map<string, {moi: boolean, okSau: boolean}>, aiCalls: {goi: number, loi: number}|null, vang: string[] }`.

- [ ] **Step 1: Viết test ma trận biên `VH1-AC-1 ` (viết trước, mỗi ô một assert):** s03 mở khi `l6.b` mới; heartbeat DOWN từ 03:00:00Z, bayGio 03:30:00Z (10:30 VN) mở, 03:29:59Z không; DOWN từ 15:00:00Z (22:00 VN) bayGio 15:59:59Z không, 16:00:00Z mở; `laGioNgayVN` ở 23:59Z(06:59 VN)=false, 00:00Z(07:00)=true, 14:59Z(21:59)=true, 15:00Z(22:00)=false; facts 45′00″ không, 45′01″ mở; aiCalls {20,18} mở, {19,19} không, {20,17} không; `jobFail` job ngoài `jobBat` → vắng `do`, có `warn` gọi tên job; `KHUON_AUTH_FAIL` khớp `[x/vn] AUTH FAIL [S02] 2026-11-27T12:05:08.196Z`, không khớp `AUTH FAIL [S2] …`, `AUTH FAIL [S02]` thiếu giờ.
- [ ] **Step 2:** `node --test --test-name-pattern 'VH1-AC-1 ' scripts/canh-bao-day.test.mjs` → FAIL (module chưa có).
- [ ] **Step 3:** Viết `dieu-kien.mjs` theo Interfaces. Luật hồi nằm ở Task 3 (so-viec), bộ xét chỉ trả «đỏ lúc này».
- [ ] **Step 4:** Chạy lại → PASS. Phá thử: bản sao tạm `NGUONG.s03NgayPhut = 31` → ca «30′00″ mở» đỏ với tên ô; hoàn lại.
- [ ] **Step 5:** Commit `feat(scripts): VH1 bảng điều kiện cảnh báo + ma trận biên`.

### Task 2: Đọc nguồn tín hiệu (`doc-nguon.mjs`)

**independent: true** · phục vụ E6 (AC-6), E10 (AC-10), E8 (danh sách tệp)

**Files:**
- Create: `scripts/lib/canh-bao/doc-nguon.mjs`
- Test: `scripts/canh-bao-day.test.mjs`

**Interfaces:**
- Produces:
  - `NGUON_MAC_DINH(root: string, home: string) -> {heartbeat, heartbeatTrangThai, alerts, songState, watchdog, cloudSync, jobLogs: string[]}` — `jobLogs` lấy từ `StandardErrorPath` của `pipeline/cron/*.plist` (thay `$ROOT`), không chép tên tệp vào mã.
  - `docTinHieu(nguon, {bayGio: Date, vachNuoc: Record<string, number>, docAiCalls?: () => Promise<{goi, loi}>}) -> Promise<{tinHieu: TinHieu, vachNuocMoi: Record<string, number>}>` — đọc đuôi 2 MB mỗi tệp log; tệp vắng → thêm tên khoá vào `tinHieu.vang`, không ném; `docAiCalls` ném → `aiCalls = null` + `vang` thêm `ai_calls`.
  - `docAiCallsPg(databaseUrl) -> Promise<{goi, loi}>` — `SELECT count(*), count(*) FILTER (WHERE NOT ok) FROM ai_calls WHERE at > now() - interval '60 minutes'`, `SET default_transaction_read_only = on`, trần 5 s.

- [ ] **Step 1: Test `VH1-AC-6 `:** thư mục tạm có log job dạng thật (`[<bộ thu>/vn] AUTH FAIL [S02] 2026-11-27T12:05:08.196Z`) và một plist giả trỏ tới nó → `authFail.get('S02')` đúng giờ; thêm dòng S05 → hai mã; ba dòng lệch khuôn → không thêm. Test `VH1-AC-10 ` (phần đọc): xoá log heartbeat → `vang` có `heartbeat`, `facts` vẫn đọc; `docAiCalls` ném → `aiCalls === null`, `vang` có `ai_calls`. Review Focus 1–2: tệp 10.000 dòng → kết quả từ đuôi đúng; tệp ngắn hơn vạch nước → vạch về 0 và dòng JOB FAIL đầu tệp được thấy.
- [ ] **Step 2:** Chạy `--test-name-pattern 'VH1-AC-6 '` → FAIL.
- [ ] **Step 3:** Viết `doc-nguon.mjs`. Heartbeat: `chuoiDownTu` = giờ dòng DOWN đầu của chuỗi DOWN cuối không bị `up` cắt; `reason` từ dòng DOWN cuối. L6: giờ dòng `[a]|[b]|[d]` cuối (đổi `+07:00` → Date). Facts: giờ `sync bắt đầu <ISO>` đứng trước dòng `JOB STEP [cloud-sync] bước push-ops-facts mã 0` cuối.
- [ ] **Step 4:** Chạy → PASS. Phá thử: nới `KHUON_AUTH_FAIL` nhận `S\d` → ca lệch khuôn đỏ; hoàn lại.
- [ ] **Step 5:** Commit `feat(scripts): VH1 đọc tín hiệu từ log làn thu (chỉ đọc)`.

### Task 3: Sổ việc — khử trùng, nhắc, đóng (`so-viec.mjs`)

**independent: false** (dùng `xet` của Task 1) · phục vụ E2 (AC-2), E3 (AC-3), E1 (luật hồi hai lượt)

**Files:**
- Create: `scripts/lib/canh-bao/so-viec.mjs`
- Test: `scripts/canh-bao-day.test.mjs`

**Interfaces:**
- Consumes: `xet()` kết quả `do: Map`.
- Produces:
  - `TrangThai` = `{ [khoa]: {mo: true, moLuc: ISO, baoCuoi: ISO, hoiLien: number} }`.
  - `lapViec({do, trangThaiCu, issueMo: Set<khoa>, bayGio}) -> {viec: Viec[], trangThaiMoi}` với `Viec = {khoa, trang_thai: 'do'|'hoi', nguon: string|null, viec: 'mo'|'nhac'|'dong', tinHieu: string[], reason?: string, luc: ISO}`.
  - Luật: khoá đỏ mà không trong `trangThaiCu` và không trong `issueMo` → `mo`; đỏ và đã mở, `bayGio - baoCuoi ≥ 6:00:00` → `nhac`; không đỏ mà đang mở → `hoiLien += 1`, đủ 2 → `dong`; đỏ lại → `hoiLien = 0`.
  - `docTrangThai(tep) -> {trangThai, warn?}` (JSON hỏng → `{}` + warn) · `ghiTrangThai(tep, trangThai)` ghi tạm rồi `rename`.

- [ ] **Step 1: Test `VH1-AC-2 `:** ba lượt cùng `do` → đúng 1 `mo`; `trangThaiCu = {}` mà `issueMo` có `s03` → 0 `mo`; hai khoá đỏ → 2 `mo`. Test `VH1-AC-3 `: 5:59:59 → 0 `nhac`, 6:00:00 → 1; hồi 1 lượt → 0 `dong`, 2 lượt → 1 `dong`; đỏ lại sau `dong` → `mo` mới. Review Focus 3: tệp trạng thái `{oops` → `{}` + warn.
- [ ] **Step 2:** Chạy → FAIL. **Step 3:** Viết `so-viec.mjs`. **Step 4:** PASS; phá thử `>=` → `>` cho nhắc → ca 6:00 đỏ; bỏ `issueMo` → ca mất trạng thái đỏ «mở trùng khoá s03»; hoàn lại.
- [ ] **Step 5:** Commit `feat(scripts): VH1 sổ việc mở/nhắc/đóng có khử trùng`.

### Task 4: Soạn nội dung và soát tầng A (`soan.mjs`, `soat.mjs`)

**independent: true** · phục vụ E4 (AC-4), E5 (AC-5)

**Files:**
- Create: `scripts/lib/canh-bao/soan.mjs`, `scripts/lib/canh-bao/soat.mjs`
- Test: `scripts/canh-bao-day.test.mjs`

**Interfaces:**
- Produces:
  - `TEN_DIEU_KIEN` (map khoá gốc → nhãn tiếng Việt, ví dụ `s03: 'Kênh S03 đứt'`), `KHUON_DONG: RegExp[]` (mỗi dòng hợp lệ của tiêu đề/thân khớp ≥ 1 regex neo `^…$`).
  - `soan(viec: Viec) -> {tieu_de: string, than: string}` — thân có dòng `canh-bao-khoa: <khoa>`, giờ VN + UTC, ngưỡng, `reason`, tín hiệu, dòng runbook `docs/ops/de-xuat-van-hanh-on-dinh-1411.md §6`.
  - `MAU_TAI_KHOAN: RegExp[]` (`account=\S+`, `group:\d+`, SĐT VN `(\+84|0)\d{9,10}`, email).
  - `soat(goiTin: object[], entries: Entry[]) -> {chan: {path, code}[]}` — `guardValues` của `pipeline/lib/tier-a-guard.mjs` + `MAU_TAI_KHOAN`; `entries` rỗng → `chan` có `{path: '', code: 'khong-co-danh-sach-ten'}`.
  - `docEntries(root) -> Entry[]` qua `scripts/lib/tier-a-source-names.mjs` (không cần DB).

- [ ] **Step 1: Test `VH1-AC-4 `:** mọi `viec` ∈ {mo,nhac,dong} × khoá mẫu → mỗi dòng đầu ra khớp `KHUON_DONG`; fixture tín hiệu kèm dòng `KILL: L3b: group:123456 …` và dòng drift → đầu ra không chứa `123456`, mã nhóm drift, chữ `KILL`; đối chứng dương: giờ log trùng giờ UTC của thân vẫn xanh. Test `VH1-AC-5 `: tên nguồn lấy từ `docEntries(ROOT)[0]` cấy vào `tinHieu` → `chan` khác rỗng, `path` có, không có tên; bốn dạng tài khoản → chặn; `entries = []` → chặn; không cấy → `chan` rỗng.
- [ ] **Step 2:** FAIL. **Step 3:** Viết hai tệp. **Step 4:** PASS; phá thử: `soan` nối dòng log thô vào thân → ca đỏ gọi tên dòng không khớp khuôn; `soat` trả `{chan: []}` cố định → ca cấy đỏ «gửi khi còn tên nguồn»; hoàn lại.
- [ ] **Step 5:** Commit `feat(scripts): VH1 soạn nội dung khuôn đóng + soát tầng A trước khi gửi`.

### Task 5: Bộ gửi dispatch và CLI (`gui.mjs`, `canh-bao-day.mjs`)

**independent: false** (ghép Task 1–4) · phục vụ E2, E9 (AC-9), E10 (AC-10), E5 (luồng thoát 3)

**Files:**
- Create: `scripts/lib/canh-bao/gui.mjs`, `scripts/canh-bao-day.mjs`
- Test: `scripts/canh-bao-day.test.mjs` (gh giả: tệp thực thi trong thư mục tạm đứng đầu PATH, ghi `argv` + stdin vào `goi.log`, đọc phản hồi từ tệp kịch bản)

**Interfaces:**
- Produces:
  - `GOI_TIN_PHIEN_BAN = 1`; `dongGoi(viec, noiDung) -> {event_type: 'canh-bao', client_payload: {v: 1, khoa, trang_thai, nguon, viec, tieu_de, than}}`; `docGoiTin(json) -> Viec & {tieu_de, than}` — bộ đọc mẫu, ném khi lệch khuôn.
  - `taoBoGui({kho = 'phanlemanh/onehub-coord', ghBin = 'gh', tranGiay = 20})` → `{kiemRiengTu(): boolean, issueMo(): Set<khoa>, gui(goi): void}` — `gh repo view <kho> --json isPrivate`, `gh issue list -R <kho> --label canh-bao --state open --json body` (rút `canh-bao-khoa:`), `gh api repos/<kho>/dispatches --input -`. Lỗi/treo → ném `LoiGui`.
  - CLI `node scripts/canh-bao-day.mjs [--gio-gia <ISO>] [--goc <dir>] [--home <dir>] [--trang-thai <tệp>] [--kho <owner/repo>] [--thu]` (`--thu` = in việc, không gửi). Tệp trạng thái mặc định `state/canh-bao-day.json` (gitignored), khoá `state/canh-bao-day.lock` (`O_EXCL`). Luồng: đọc → xét → lập việc → soạn → soát (chặn → in `CHẶN [tầng A] <path> <code>`, thoát 3, KHÔNG gọi gh ghi) → kiểm riêng tư (công khai → thoát 4) → gửi từng việc; việc gửi hỏng không vào `trangThaiMoi` → thoát 4.
- [ ] **Step 1: Test `VH1-AC-9 `:** gh giả trả `isPrivate:false` → thoát 4, `goi.log` không có `dispatches`; mọi lời gọi ghi có `repos/phanlemanh/onehub-coord/dispatches`; round-trip: gói tin đọc từ `goi.log` (do CLI thật sinh) qua `docGoiTin` → đúng `khoa/viec/tieu_de/than`; kiểm tĩnh: quét `import`/`spawn`/`execFile` trong `scripts/canh-bao-day.mjs` + `scripts/lib/canh-bao/*.mjs` → chỉ `node:*`, đường tương đối trong kho, `'gh'`; bản sao có `spawn('openclaw')` → đỏ gọi tên tệp + dòng; băm tệp log fixture trước/sau bằng nhau. Test `VH1-AC-10 `: gh giả thoát 1 / treo 25 s / in `not logged in` → thoát 4 + dòng lỗi, lượt sau đúng 1 `dispatches` mở; DATABASE_URL `postgres://x@127.0.0.1:1/x` + dòng L5b mới → WARN `ai_calls`, 0 `model-hong`, 1 `mo` khoá `l5b-db`, thoát 0. Test `VH1-AC-2 ` (đầu-cuối): ba lần CLI cùng fixture → 1 `mo`. Review Focus 4: tệp khoá có sẵn → thoát 0 «lượt trước còn chạy».
- [ ] **Step 2:** FAIL. **Step 3:** Viết `gui.mjs` + CLI. **Step 4:** PASS; phá thử: ghi trạng thái trước khi gửi → ca «lượt sau gửi lại» đỏ; bỏ try/catch quanh `docAiCalls` → ca DB đỏ; hoàn lại.
- [ ] **Step 5:** Commit `feat(scripts): VH1 bộ gửi repository_dispatch + CLI canh-bao-day`.

### Task 6: Harness phát lại log thật (`scripts/canh-bao-day/acceptance.mjs`)

**independent: false** (chạy CLI Task 5) · phục vụ E7 (AC-7), E8 (AC-8)

**Files:**
- Create: `scripts/canh-bao-day/acceptance.mjs`

**Interfaces:**
- Consumes: CLI Task 5 với `--gio-gia`, `--goc`, `--home`, `--trang-thai`; gh giả như Task 5 (kịch bản: `isPrivate:true`, `issue list` trả issue mà chính gh giả đã «mở» qua dispatch trước đó — gh giả giữ sổ issue để khử trùng thật).
- Produces: `node scripts/canh-bao-day/acceptance.mjs su-co-1311|tuan-khoe [--pha-thu]`.
  - Chép log thật (`~/.openclaw/logs/oneinvest-zalo-pipe.log`, `pipeline/logs/zalo-watchdog-alerts.log`, `zalo-watchdog.log`, `cloud-sync.log`, log job theo plist) vào thư mục tạm, cắt theo khoảng (`su-co-1311`: 2026-11-13T00:00Z → 2026-11-14T12:00Z; `tuan-khoe`: 7 ngày trước mốc log mới nhất), không chép tệp cờ hiện tại. Băm tệp gốc trước và sau.
  - Tick 5′ suốt khoảng; in `mở <khoa> lúc <Z>`, `nhắc <khoa> lúc <Z>`, `đóng <khoa> lúc <Z> — luật hồi thoả bởi: <dòng log>`, danh sách mọi dòng `up` trong khoảng, `issue khoá s03: <n>`, `tổng issue: <n>`, `băm log gốc không đổi`.
  - `su-co-1311` đạt khi: `mở s03` ≤ 01:29Z, đúng 1 issue khoá `s03`, nhắc ở mỗi mốc 6 giờ khi còn đỏ, có `đóng s03`. `tuan-khoe` đạt khi tổng ≤ 5 và có `mở auth-fail-S02` trong 10′ sau dòng `AUTH FAIL [S02]` đầu của khoảng. Hỏng → thoát 1 gọi tên điều kiện (`≤ 35′`, `≤ 5`…); log 13/11 không còn → thoát 2 «không có log 13/11 trên máy này».
  - `--pha-thu`: chạy CLI với biến `CANH_BAO_PHA_THU=chi-heartbeat|bo-khu-trung` (CLI đọc biến này CHỈ khi `--gio-gia` có mặt) để chứng chiều đỏ.
- [ ] **Step 1:** Viết harness. **Step 2:** `node scripts/canh-bao-day/acceptance.mjs su-co-1311` → thoát 0, các dòng trên. **Step 3:** `--pha-thu` → thoát 1 với `≤ 35′`. **Step 4:** `tuan-khoe` → thoát 0; `--pha-thu` → thoát 1 với `≤ 5`. **Step 5:** Commit `test(scripts): VH1 harness phát lại sự cố 13/11 và tuần khoẻ trên bản chép log`.

## Verify cuối S3

- `node --test scripts/canh-bao-day.test.mjs` xanh; tám lệnh `config:executors.test.vh1_*` mỗi lệnh chạy ≥ 1 ca.
- `cd app && npx tsc --noEmit` không áp (không đụng TS); `node --check scripts/canh-bao-day.mjs scripts/lib/canh-bao/*.mjs`.
- `git diff --name-only origin/main` chỉ gồm vùng của hàng + `_acceptance/`, `docs/superpowers/`, `PRODUCT-MAP.md`, `LO-TRINH.html`.
