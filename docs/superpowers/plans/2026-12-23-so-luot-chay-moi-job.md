# BT6 sổ lượt chạy mọi job — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sổ lượt chạy của BT5 nhận đủ sáu lịch đã in giờ từng bước, và một lệnh gọi tên 19 lịch chưa đo được.

**Architecture:** Migration 182 thêm cột lịch và dấu «lượt có thể kết thúc ở đây» vào bảng của BT5. `job.mjs` khai theo lịch, tên mang tên nguồn ghi băm;
bộ nạp tìm log qua tệp lịch đang cài. Gom lượt theo (lịch, tác vụ). `--phu` so lịch đang cài với hai danh sách khai báo.

**Tech Stack:** Node 24 `.mjs`, `pg`, PostgreSQL 17, bash 3.2, `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-23-so-luot-chay-moi-job-design.md` · hợp đồng và phép đo ở `_acceptance/so-luot-chay-moi-job/`.

## Global Constraints

- Số migration là **182** (giám sát cấp 23/12). Migration đã commit không sửa.
- Trong `scripts/`, `collector/`, `pipeline/cron/` chỉ đổi `scripts/ranh-gioi/luat.json`. Không nhập gì từ `scripts/lib/canh-bao/`.
- Không dòng thêm nào chứa tên thật của nguồn, kể cả trong test và chú thích: dùng tên ngắn `s03-nap-dem`, `nap-s05`, `s06-ngay`… hoặc băm.
- Bộ nạp chỉ mở log để đọc. Đọc trọn log mỗi lượt. Nạp lại dưới 5 giây, nạp lần đầu dưới 60 giây trên log thật ở M5.
- Mã thoát giữ như BT5: 0 bình thường · 1 lỗi khác hoặc thiếu dòng · 2 log vắng, lịch vắng hoặc chưa áp migration · 3 có dòng lỗi hay bước lạ MỚI.
- Test DB chạy dưới `db/db-thu.sh`, trên M5 hoặc khi giữ khoá `s4`; không bao giờ vào DB :5433 của máy thu khi không giữ khoá.
- Mỗi ca chiều đỏ phá một BẢN SAO trong thư mục tạm và ghim thông điệp.
- Bộ thử BT5 chỉ đổi đúng tám chỗ ở Task 1 và Task 4, theo tiêu chí 9 bản sửa (dưới đây). Không bỏ ca nào, không bỏ khẳng định nào.
- Những chữ sau của mã BT5 phải giữ nguyên, mỗi chuỗi đúng một chỗ, vì ca chiều đỏ của BT5 phá đúng chuỗi ấy: ở `nap.mjs` là
  `docLog(readFileSync(log), job)` và `rows.filter((r) => !daNap.has(khoaDong(r)))`; ở `doc.mjs` là `if (tach) rows.push({ ...tach, ...vi });` và
  `createHash("sha256").update(dong)`; ở `gom.mjs` là dòng `for (let n = 2; …)`; ở `job.mjs` là `export const JOBS = [`, `"pipeline/logs/chotot.log"`
  và `"xep-hang-gia"`. Tên ràng buộc khoá vẫn là `job_step_runs_line_key`.

## Tiêu chí 9 phải sửa (chờ Mạnh duyệt cùng kế hoạch)

Bản đã duyệt nói bộ thử BT5 «chỉ thêm tên cột mới và đổi câu báo». Đọc trọn bộ thử thì không làm được: khung của nó dựng DB chỉ bằng migration 178, mà
tiêu chí 1 đòi mã mới dừng ở lược đồ 178, nên mọi ca nạp thật sẽ đỏ. Bản sửa đề nghị:

> AC-9: Given bộ thử của BT5 đã ký, When vòng này sửa nó vì migration 182 đổi lược đồ, Then thay đổi chỉ gồm: khung dựng DB áp thêm 182, dòng mẫu và danh
> sách cột nhận cột mới, ca «áp lại» áp lại 182, hai ca chiều đỏ phá khoá và phá view chuyển sang phá ở 182, ca nhiều job trỏ sang thư mục lịch tạm; không ca
> nào, không khẳng định nào bị bỏ, nới hay bỏ qua, và mọi phép đo của BT5 vẫn xanh.

Câu «chưa áp 178» giữ nguyên cho DB trống; bộ thử thuần của BT5 không đổi dòng nào. E10 đổi theo: mọi dòng bị bớt phải nằm trong danh sách tám chỗ ghi sẵn ở
`_acceptance/so-luot-chay-moi-job/probes/bo-thu-bt5.sh`; 42 ca và 162 lời gọi `assert` không giảm.

## Review Focus

1. Lượt mới nhất của lịch chết ở bước đầu, rồi lượt một bước hợp lệ đến trong hai giờ: hai lượt bị gộp, ra `incomplete`; không được ra `ok` → Task 3.
2. Tệp lịch dùng đường `~/dev/one-invest` (symlink) và lịch khác dùng `~/dev/onehub-invest`: cùng một log phải ra cùng `log_file` → Task 2.
3. Hai nhãn lịch cùng trỏ một log: hai mục không được nhân đôi dòng → Task 2.
4. Bước mang tên nguồn mà tệp bọc đổi tên: báo «bước lạ» bằng tám ký tự băm, không in tên → Task 2, Task 5.
5. Dòng không giờ nằm sau dòng có giờ (đồng hồ hỏng): không vào truy vấn 7 ngày, có trong số «không rõ ngày» → Task 4.

---

### Task 1: Migration 182 và tệp lùi

**Files:** Create `db/migrations/182_so_luot_chay_theo_lich.sql`, `db/migrations/lui/lui-182.sql`; Modify `pipeline/scripts/so-luot-chay.test.mjs` (bảy chỗ, xem dưới);
Test `pipeline/scripts/so-luot-chay-moi-job.test.mjs`.

**Interfaces — Produces:** `job_step_runs.schedule text NOT NULL`, `job_step_runs.ends_run boolean` (trống ở dòng cũ), `job_step_rejects.schedule text NOT NULL`;
khoá `(schedule, job, line_hash, repeat_no)` ở cả hai bảng; view `job_runs` thêm cột cuối `schedule`, `GROUP BY schedule, job, run_key`.

Luật trạng thái của view, xét theo thứ tự: có bước hỏng → `failed`; đếm đủ `steps_expected` → `ok`; còn là lượt mới nhất của (lịch, tác vụ) và kết thúc
chưa quá hai giờ → `open`; bước cuối có `ends_run` → `ok`; còn lại `incomplete`. Lượt mới nhất không có giờ mà chưa đủ bước là `open`, như BT5.

- [ ] Viết ca `SLM-AC-1`: dựng tới 178, chèn lượt S06 ở ba trạng thái, chụp mọi ô, áp 182 hai lần. Khẳng định: ô cũ và trạng thái bằng ảnh chụp;
  `schedule = 's06-ngay'` ở mọi dòng; số dòng không đổi.
- [ ] Viết ca lùi: thêm dòng của đủ sáu lịch, chạy `lui-182.sql`, danh sách cột bằng danh sách của 178, số dòng và nội dung giữ nguyên. Ca trùng khoá cũ: hai
  lịch cùng `(job, line_hash, repeat_no)` thì tệp lùi `RAISE EXCEPTION 'không lùi được: % dòng trùng khoá cũ'` và không đổi gì.
- [ ] Chạy trên M5, thấy đỏ vì chưa có tệp migration.
- [ ] 182 lập lại khoá bằng đúng tên cũ (`DROP CONSTRAINT IF EXISTS job_step_runs_line_key` rồi thêm lại với `schedule`) và viết lại trọn view, giữ chuỗi
  `count(DISTINCT step_no)::integer ` đúng một chỗ để ca chiều đỏ phá được. Sau 182 không áp lại 178 được nữa (view đã có thêm cột): ghi ở đầu tệp 182.
- [ ] Viết migration: thêm cột, `UPDATE … SET schedule = 's06-ngay' WHERE schedule IS NULL`, đặt `NOT NULL`, đổi khoá, `CREATE OR REPLACE VIEW` với cột mới ở cuối. Cả tệp chạy
  lại không lỗi và không đổi dòng. Viết tệp lùi trong một giao dịch, kiểm trùng trước khi bỏ cột.
- [ ] Sửa bộ thử BT5 đúng bảy chỗ: hằng `TEP_182` và `sql182`; `schemaRieng` áp 182 sau `migration` (trừ `migration: null`), nhận `sau182` để phá; dòng mẫu
  `DONG` thêm `schedule: "s06-ngay"`; `COT` thêm bốn tên cột; ca «áp lại» gọi `sql182()`; `trungdo` phá khoá ở 182; `kiemThieuBuoc` phá view ở 182.
- [ ] Chạy phần bộ thử BT5 không gọi `nap.mjs` và ca của Task 1, xanh. Các ca gọi `nap.mjs` đỏ tới hết Task 4, vì mã nạp chưa ghi lịch. Commit `feat(db): …`.

### Task 2: Khai báo theo lịch, tìm log qua tệp lịch

**Files:** Modify `pipeline/so-luot-chay/job.mjs`; Create `pipeline/so-luot-chay/{job-theo-lich,lich}.mjs`; Test `pipeline/scripts/so-luot-chay-moi-job-thuan.test.mjs`.

**Interfaces — Produces:**
- `JOBS` ở `job.mjs` giữ đúng một mục S06 (bộ thử BT5 ghim), chỉ thêm `schedule`, `label`. Sáu mục mới ở `THEO_LICH` trong `job-theo-lich.mjs`, để `"xep-hang-gia"` vẫn
  đúng một chỗ ở `job.mjs`. `MUC = [...JOBS, ...THEO_LICH]`, bảy mục `{ schedule, label, job, source, steps, log?, ten?, oldSteps?, shortForms? }`. `label`, `job` và mỗi phần tử của `steps` là chữ thường, hoặc `"sha256:<64 hex>"`
  khi mang tên nguồn. `source` là `S0x` hoặc `null`. `shortForms: string[][]`.
- `CHUA_IN` (cùng tệp): `{ schedule, label, reason, lane, running? }[]`, 19 mục; `lane` ∈ `ZCode | Claude | LL` (12, 4 và 3 lịch); `running: true` chỉ cho collector API.
- `khopTen(chu: string, khai: string): boolean` ở `lich.mjs`, băm `chu` khi `khai` bắt đầu bằng `sha256:`.
- `docLich(dir: string): { label, log }[]` ở `lich.mjs`: đọc `com.oneinvest.*.plist`, lấy `Label` và `StandardOutPath` bằng biểu thức chính quy trên XML; tệp nhị
  phân thì ném `lịch không đọc được: <tám ký tự băm tên tệp>`.
- `tenThat(buf: Buffer, khai: string): string | null` ở `lich.mjs`: quét các tên trong ngoặc của dòng ghim, trả tên khớp `khai`; không thấy thì `null`. `docLog(buf, job)`
  của BT5 không đổi: bộ nạp tìm tên thật trước rồi gọi như cũ. `kiem.mjs` tự tìm tên bằng phép riêng, không nhập `lich.mjs`, để hai bên còn soi được nhau.
- `logCua(muc, lich): string | null` ở `lich.mjs`: lịch đang cài khớp nhãn thì lấy đường log ở đó; không có thì lấy `muc.log` nếu khai; không có nữa thì `null`.

- [ ] Viết ca: bảy mục khớp đúng log mẫu do `job_step` thật sinh; tên gần giống (`<tên>-2`) không khớp; hai đường symlink ra cùng `log_file`.
- [ ] Viết ca `SLM-AC-7`: bóc dãy `job_run` và `job_step` từ `scripts/cloud-sync.sh` và các `scripts/*-daily.sh` liên quan, so bằng `khopTen` với `steps`; bản
  sao tệp bọc thêm một bước thì đỏ, thông điệp chứa tên ngắn của lịch.
- [ ] Chạy, thấy đỏ; viết mã; chạy, xanh. Commit.

### Task 3: Gom lượt theo lịch, chuỗi cũ và dạng ngắn

**Files:** Modify `pipeline/so-luot-chay/gom.mjs`; Test cả hai tệp thử của vòng.

**Interfaces — Produces:** `ganLuot(moi, { cuoi, steps, daCo, oldSteps?, shortForms?, daCoBuocMoi? }) → (dòng & { runKey, stepNo, stepsExpected, endsRun })[]`. `cuoi` thêm `steps: string[]`, dãy bước của
lượt đang dở đọc từ sổ. `daCoBuocMoi: boolean` là «sổ đã có bước mà chuỗi cũ không có»; hàm tự lật nó khi gặp bước ấy trong `moi`.

Ba tham số đầu giữ như BT5, ba tham số sau vắng thì hành vi y như BT5.

`endsRun` đúng khi dãy bước của lượt, gồm dòng này, bằng `steps`, bằng một phần tử của `shortForms`, hoặc bằng `oldSteps` khi `daCoBuocMoi` còn sai.

- [ ] Viết ca `SLM-AC-4`: bảng viết trước, bảy mục × mỗi dạng của trục B, số khẳng định bằng số ô; nạp trọn và nạp từng dòng ra cùng trạng thái sau mỗi dòng;
  không lượt nào ra `ok` rồi rút lại.
- [ ] Viết ca `SLM-AC-3` cho hai lịch S03 xen kẽ và tác vụ lồng, theo hai thứ tự nạp.
- [ ] Viết hai ca chiều đỏ trên bản sao: gom chỉ theo tên, gom chỉ theo lịch; cả hai đỏ «lượt lẫn».
- [ ] Chạy, đỏ; viết mã; xanh, kèm bộ thử THUẦN của BT5 (không sửa dòng nào). Ca cần DB của `SLM-AC-3`, `SLM-AC-4` xanh ở cuối Task 4. Commit.

### Task 4: Bộ nạp và phép kiểm nhiều lịch

**Files:** Modify `pipeline/so-luot-chay/nap.mjs`, `kiem.mjs`; Test `pipeline/scripts/so-luot-chay-moi-job.test.mjs`.

**Interfaces:** Consumes `MUC`, `docLich`, `logCua`, `tenThat`, `docLog`, `ganLuot`. Produces: chạy trần thì đủ bảy mục; `--log <tệp>` chỉ chạy `JOBS`, như BT5; cờ
`--lich <thư mục>` (mặc định `~/Library/LaunchAgents`); mục không khai `schedule` lấy tên tác vụ làm lịch; `napJob(client, khai, { log, thu })` ghi
`schedule`, `ends_run`; `kiem()` trả thêm `choNap`, `luot7Ngay`, `khongRoNgay`.

Dòng in của `--kiem`: `<tên mục>: trong log N · trong sổ M (P%) · không đọc được K · chờ nạp C · lượt 7 ngày L · không rõ ngày D`: ba số đầu và chữ của
BT5 giữ nguyên chỗ. `<tên mục>` là `muc.ten` nếu khai, không thì `muc.job`: mục S06 không khai `ten` nên vẫn in `chotot-daily:` như bộ thử BT5 ghim; sáu mục
mới khai `ten` là tên ngắn, riêng tác vụ lồng là `s03-nap-dem/doc-gop`. Lệnh `--phu` luôn gọi bằng `schedule`. DB trống vẫn nói «chưa áp 178» như BT5. Lược đồ thiếu cột `schedule` thì thoát 2 với câu
`chưa áp 182 (db/migrations/182_so_luot_chay_theo_lich.sql)`, không ghi gì.

- [ ] Viết ca `SLM-AC-2`: bảy mục, đọc lại từng ô; biên 29 và 31 phút của «chờ nạp»; lượt 8 ngày tuổi không đếm; xoá một dòng sổ thì mã 1.
- [ ] Viết ca `SLM-AC-8`: một log vắng, một log lệch khuôn, năm mục còn lại nạp đủ; mã khác 0; gọi đúng tên ngắn. Đối chứng: mọi log lành thì mã 0, không gọi tên mục nào. Ca lược đồ 178: mã 2, 0 dòng ghi.
- [ ] Sửa chỗ thứ tám của bộ thử BT5: ca «nhiều job» chạy với `--lich <thư mục tạm>`, để không đọc lịch thật của máy.
- [ ] Chạy, đỏ; viết mã; xanh, kèm TRỌN bộ thử BT5 (42 ca). Commit.

### Task 5: Lệnh `--phu`

**Files:** Create `pipeline/so-luot-chay/phu.mjs`; Modify `nap.mjs` (cờ `--phu`, không cần DB); Test tệp thử thuần.

**Interfaces — Produces:** `doPhu(lich, { MUC, CHUA_IN }) → { coSo, chuaDo, chayLienTuc, la, vang, ma }`.

Dòng đầu in `sổ phủ 6 trên 25 lịch · chưa đo 18 · chạy liên tục 1`, rồi mỗi lịch chưa đo một dòng `<tên ngắn>: <lý do> — <làn>`. Lịch lạ in `lịch lạ: <tám ký tự băm>`,
lịch khai mà không cài in `lịch vắng: <tên ngắn>`; có một trong hai thì mã 1.

- [ ] Viết ca `SLM-AC-5` trên thư mục tạm 25 lịch: ba con số; không có chuỗi `100%`; thêm một lịch lạ, gỡ một lịch; nhãn lạ chứa tên giả lập thì đầu ra không có tên ấy.
- [ ] Chạy, đỏ; viết mã; xanh. Commit.

### Task 6: Số thứ nhất, phép đo của hồ sơ, hồ sơ áp

**Files:** Modify `scripts/ranh-gioi/luat.json` (`"so_luot_chay": { "bang": "job_step_runs" }`), `_acceptance/config.yaml` (năm khoá `slm_*`); Create
`_acceptance/so-luot-chay-moi-job/probes/{log-that.sh,dem-rieng.py,diff-vong.mjs,bo-thu-bt5.sh}`, `_acceptance/so-luot-chay-moi-job/ap-may-thu.md`.

- [ ] Chạy `node --test scripts/ranh-gioi.test.mjs` trước và sau khi đổi `luat.json`; ca nào ghim «0%» của kho thật thì báo giám sát trước khi sửa.
- [ ] `diff-vong.mjs`: đọc tệp đổi ở từng commit không phải commit gộp trên nhánh, giữa hai sha ghi trong `diff-vong.json`; có ca tự thử trên kho tạm theo E8.
- [ ] Sửa AC-9 và E10 theo bản Mạnh duyệt, ghi một dòng sổ. `bo-thu-bt5.sh`: so bộ thử BT5 giữa hai sha theo E10 rồi chạy trọn bộ thử ấy; có hai ca phá trên bản sao.
- [ ] `dem-rieng.py`: đếm lượt theo trạng thái từ log, không dùng mã Node của vòng. `log-that.sh`: thiếu bản chép log thì thoát 3; đo hai trần; cắt đầu, thay tệp.
- [ ] `ap-may-thu.md` đủ năm phần, khối lệnh áp và lùi nằm giữa hai mốc để E9 rút ra chạy.
- [ ] Bản chép log thật đưa sang M5: xin giám sát đường chép trước khi làm. Commit.

### Task 7: Chấm

- [ ] `/verify` cho pipeline và scripts; bốn bộ quét chỉ CI chạy, kèm `CI=true`.
- [ ] Xin khe, chấm; ghim BT5 và BT6 chung một làn trên M5.

## Thứ tự và cách làm

Task 1 → 2 → 3 → 4 nối tiếp vì dùng chung giao diện; Task 5 và phần `luat.json` của Task 6 độc lập sau Task 2. Đề nghị làm trong một phiên, soát độc lập một lần ở cuối:
các phần nhỏ và buộc vào nhau, chia thợ chỉ thêm bàn giao.
