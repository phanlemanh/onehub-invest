# VH5 job hỏng thì báo — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Job trên máy thu hỏng thật thì kho cảnh báo riêng tư có đúng một issue, job hồi thì issue tự đóng; lỗi riêng của bước đọc
model chỉ là một dòng WARN có đếm.

**Architecture:** Mỗi lượt 5 phút, bộ đẩy của VH1 đọc thêm kết cục mà launchd giữ cho 18 job, phần nhật ký của lượt vừa xong (ba job)
và thước «Đồng bộ cloud» của HT27. Một hàm thuần `xetJob` đổi ba tín hiệu ấy thành khoá `job-fail:<tên>` đang đỏ; sổ việc, bộ soát
tầng A và bộ gửi của VH1 dùng lại. Khối `JOB FAIL` cũ và `JOB_BAT` rỗng giữ nguyên.

**Tech Stack:** Node 24 ESM `.mjs`, `node:test`, Python 3 (bộ trích nhật ký). Không thêm gói nào.

**Spec:** `docs/superpowers/specs/2026-12-21-don-bao-dong-gia-design.md` · hợp đồng `_acceptance/don-bao-dong-gia/contract.md` ·
evals `_acceptance/don-bao-dong-gia/evals.yaml` · số đo `docs/research/job-hong-thi-bao-2112.md`.

## Đối chiếu với HT27 (PR 817, vào `main` sau khi hợp đồng được duyệt)

Giao diện hợp đồng dựa vào còn đúng: cờ `--chi-cloud-sync`, thoát 1 khi đỏ, dòng mở đầu `⚠️ Đồng bộ cloud: hỏng`, ngưỡng mặc định 2, tự
gửi webhook khi đỏ (`scripts/check-freshness.mjs`, hàm `main`, `ketThuc`, `dongCloudSync`). HT27 chưa nối thước vào bộ đẩy, nên AC-7
còn nguyên việc. Năm chỗ khác giả định:

| # | Hợp đồng, thiết kế nói | Mã sau HT27 | Kế hoạch xử lý |
|---|---|---|---|
| L1 | «Job treo không thoát» là ô bỏ (Coverage; thiết kế §9) | Lượt đủ 60 phút chưa có dòng kết thì thước đỏ ngay (`xetCloudSync`, biến `treo`) | Làm đúng chữ AC-7: thước đỏ thì mở. Cloud-sync treo sẽ có issue. Hỏi-2 |
| L2 | «Mọi chuỗi thước thấy đều nằm trong một chuỗi launchd thấy» (thiết kế §6) | Không còn đúng với lượt treo, lượt hỏng dài từ 60 phút (`quaMuc`), lượt mất dòng kết (`matKet`) | Trên nhật ký 08–21/12 vẫn ra 8 issue ở cả hai cách, xem «Số đã thử» |
| L3 | Ngưỡng 3 cho cloud-sync còn 3 issue (thiết kế §8, E9) | Thước tự đỏ từ 2 lượt, nên con số 3 chỉ đúng khi tắt thước | E9 đo ngưỡng 1 và 3 ở cách không thước |
| L4 | Dòng của thước, không nói luồng | Đỏ ra stderr; ổn và «không đo được» ra stdout | Đọc cả hai luồng, chỉ nhận dòng đỏ ở stderr |
| L5 | (không nhắc) | Hồ sơ HT27 giao hàng VH18 vá thêm: DB sập thì lệnh `check-freshness` đầy đủ không nói gì về cloud | Bộ đẩy gọi `--chi-cloud-sync`, không cần DB, nên vẫn báo. Lệnh đầy đủ KHÔNG được vá ở hàng này |

`scripts/cloud-sync.sh`, `scripts/zalo-import-daily.sh`, `scripts/lib/freshness.mjs` nằm trong vùng được sửa nhưng kế hoạch không chạm:
hợp đồng đã đặt hai tệp đầu ở «Out of scope», còn thước đồng bộ cloud nằm ở `check-freshness.mjs`.

**Số đã thử (22/12, chỉ đọc nhật ký ở máy thu, hàm thật của HT27, đọc mỗi 5 phút):** cloud-sync 8 issue khi không thước và 8 khi có
thước (đã bỏ lượt đang chạy dở ở cuối nhật ký), ở ba pha lệch nhau; thước đỏ một mình khoảng 3 lượt đọc trong 14 ngày, vì nó thấy bước
`sync-cloud` hỏng trước khi cả job thoát. Bảy job kia trong 13 issue lấy từ `phat-lai-14-ngay.py`, chưa thử qua mô phỏng lượt đọc.

## Global Constraints

- Ngưỡng đồng bộ cloud: 2 lượt đỏ liền (Mạnh duyệt 21/12). Bảng 18 job, 5 nhãn chưa bật, ngưỡng, mã không tính: chép đúng thiết kế §3.
- Không sửa plist, không khởi động lại dịch vụ, không migration, không ghi DB.
- Không chạm: `db/migrations/`, `collector/`, `_acceptance/config.yaml`, `docs/plan/lo-trinh.json`, `scripts/install-*`,
  `scripts/zalo-*.sh`, `pipeline/cron/`.
- Không sửa `scripts/lib/canh-bao/doc-nguon.mjs` và `dieu-kien.mjs`: hồ sơ đã ký của HT27, `dead-man-ngoai-may`, `dong-chuan-auth-fail`
  trỏ đích danh hai tệp ấy; cần gì thì import.
- `scripts/canh-bao-day.test.mjs` không đổi dòng nào (AC-10).
- Chữ issue chỉ từ khuôn đóng: không tên nguồn thật, tên miền, email, đường dẫn hay chữ nhật ký. WARN gọi job bằng tên ở bảng; chỉ nhãn lạ
  mới in nhãn. Commit, tài liệu và lời báo gọi nguồn bằng mã S0x.
- Đầu ra `launchctl print` có biến môi trường: chỉ giữ các dòng cần, không lưu, không in phần còn lại.
- Test của hàng thuần: `launchctl`, `gh` giả, không DB, không mạng ngoài máy. Trên Mac mini chỉ chạy đích danh `scripts/canh-bao-job.test.mjs`.
  `scripts/canh-bao-day.test.mjs` có một ca (chạy qua symlink) mở kết nối đọc tới `:5433`, nên chạy ở M5 hay CI, trên Mac mini thì hỏi giám sát trước.
- Chiều đỏ chạy bằng bản chép tạm bị sửa chuỗi, không thêm cờ phá vào mã thật.

## Review Focus

1. Đọc gộp có hai bước con: hôm qua hỏng vì model, hôm kia hỏng vì lý do khác → lỗi thật, không được miễn.
2. Bước model hỏng rồi cả lượt bị dừng bởi trần giờ hay tín hiệu: mã thoát khác mã của bước → lỗi thật.
3. Mất tệp trạng thái khi issue còn mở và lịch chưa chạy lại (`runs = 0`) → không mở trùng, cũng không đóng.
4. Lượt xong và lượt kế bắt đầu giữa hai lần đọc: deadlock của lượt nào tính cho lượt ấy.
5. `launchctl` treo → lượt bộ đẩy vẫn xong dưới 30 giây và điều kiện S03 vẫn được xét.

Mỗi dòng có một test ở task sở hữu (đánh dấu «RF-n»).

## Tệp

| Tệp | Trách nhiệm |
|---|---|
| `scripts/lib/canh-bao/job.mjs` (mới) | Bảng job, bảng chưa bật, bước model; đọc đầu ra `launchctl print`; kết cục một lượt |
| `scripts/lib/canh-bao/nhat-ky-luot.mjs` (mới) | Phần nhật ký của đúng lượt vừa xong; deadlock; lượt chỉ lỗi model |
| `scripts/lib/canh-bao/xet-job.mjs` (mới) | Ghép launchd, nhật ký, thước thành khoá đang đỏ, WARN, trạng thái mới |
| `scripts/canh-bao-day/goi-lenh.mjs` (mới, Hỏi-1) | Chỗ duy nhất gọi `launchctl` và lệnh thước |
| `scripts/lib/canh-bao/soan.mjs`, `so-viec.mjs`, `scripts/canh-bao-day.mjs` | Khuôn chữ mới; chở số của job; nối vào lượt |
| `scripts/canh-bao-job.test.mjs` (mới) | Mọi ca `VH5-AC-1` tới `VH5-AC-9` |
| `_acceptance/don-bao-dong-gia/{do,fixtures,rang}/` | Bộ trích, dữ liệu trích, phép chạy khô |

---

### Task 1: Dữ liệu trích từ máy thu

Phục vụ E1, E4, E5, E6, E9 · independent: true · verify: `python3 _acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py --kiem-fixture`

Chạy trên Mac mini, chỉ đọc nhật ký và `launchctl`. Trích sau 07:00 giờ VN 22/12 để trọn ngày 21/12 giờ UTC.

**Files:**
- Modify: `_acceptance/don-bao-dong-gia/do/phat-lai-14-ngay.py` (thêm `--xuat <thư mục>`, `--kiem-fixture`)
- Create: `_acceptance/don-bao-dong-gia/do/chup-launchctl.mjs`; `_acceptance/don-bao-dong-gia/fixtures/{launchctl-2112.json, nhan-23.json, chuoi-luot.json, nhat-ky/*.log}`

**Interfaces:**
- Produces: `launchctl-2112.json` = `{ [nhan]: string }`, mỗi giá trị là các dòng cấp một (một tab) `state`, `runs`, `last exit code`,
  `last exit reason`, `last terminating signal` có thật; `nhan-23.json` = mảng nhãn; `chuoi-luot.json` =
  `{ trichLuc, cuaSo: [tu, den], soLuot: {job: n}, bam, luot: { [tenJob]: Array<{ bd: ISO, kt: ISO, ma: number, dl: boolean, maSync?: number, giaySync?: number }> } }`.

- [ ] **Step 1:** Ghi lại đầu ra hiện tại của `phat-lai-14-ngay.py`. Thêm `--xuat`. Đầu ra khi không có cờ phải không đổi một ký tự (`diff`).
  - Cloud-sync: `kt` = `bd` + tổng giây các bước; `ma` = mã bước hỏng đầu tiên. Lượt cuối chưa xong thì bỏ, `cuaSo.den` = giờ xong của
    lượt cuối: để lượt đang chạy trong dữ liệu thì thước coi là treo và mở thừa một issue (đã gặp khi thử).
  - `s03-nap-15phut`: nhật ký không có giờ riêng từng lượt, chỉ có giờ snapshot. Lấy max(giờ snapshot, lượt trước + 6 phút) để không hai lượt nào rơi vào cùng một lần đọc.
  - Thêm chuỗi của job nạp S05 (chỉ cho đối chứng E9). Số phải ra gần 33 đỏ trên 52 lượt của tài liệu đo; lệch thì ghi số thật và báo.
- [ ] **Step 2:** Viết `chup-launchctl.mjs`, chạy một lần, rồi đọc lại tệp ra: không dòng nào ngoài năm khuôn trên, không biến môi trường.
- [ ] **Step 3:** Cắt đoạn nhật ký thật vào `fixtures/nhat-ky/`, chỉ giữ dòng `JOB …`, `sync bắt đầu`, `bước phụ:`, `lượt nhanh:`, dòng dấu
  lỗi model và dấu DB (bỏ phần sau dấu, bỏ mã bài): ba lượt deadlock 10/12, 11/12, 12/12; đọc gộp 27/11; mẫu soát 15/11; đêm 16/12.
- [ ] **Step 4:** `--kiem-fixture` kiểm: `soLuot` bằng độ dài từng chuỗi; giờ tăng dần; băm khớp; không tên nguồn (`soat` với `docEntries`,
  trừ nhãn launchd). Chiều đỏ: xoá một lượt ở bản chép tạm → thoát 1 gọi tên job.
- [ ] **Step 5: Commit** `test(acceptance): VH5 job hỏng thì báo — dữ liệu trích từ nhật ký và launchd (don-bao-dong-gia)`.

### Task 2: Bảng job và kết cục lượt (AC-1, AC-3, AC-4)

Phục vụ E1, E3, E4 · independent: false (cần Task 1) · verify: `node --test --test-name-pattern '^VH5-AC-(1|3|4) thuần' scripts/canh-bao-job.test.mjs`

**Files:** Create `scripts/lib/canh-bao/job.mjs`; Test `scripts/canh-bao-job.test.mjs`.

**Interfaces (Produces):**
- `TIEN_TO = "com.oneinvest."`; `BANG_JOB: ReadonlyArray<{ nhan, ten, nguong, boQua: number[], nhatKy?: string }>` 18 dòng (`nhatKy`
  chỉ có ở cloud-sync, s03-nap-15phut, zalo-import); `CHUA_BAT: ReadonlyArray<{ nhan, lyDo }>` 5 dòng;
  `BUOC_MODEL = ["doc-gop-hang-ngay", "mau-soat-cuon-chieu", "enrich-run"]`; `TEN_JOB` = 18 tên + 3 bước.
- `docLaunchctl(chu: string) => { xong: number, dangChay: boolean, ma: number|null, biDung: boolean, tinHieu: number|null } | null`.
- `ketCuc(xongCu: number|undefined, doc, boQua) => "xanh"|"do"|"bo-qua"|null`.

Luật đọc:
- Chỉ nhận dòng bắt đầu bằng đúng một tab. Dòng `state = active` lồng hai tab có thật ở cloud-sync, không được nhầm là trạng thái job.
- `last exit code` nhận `N` và `N: CHỮ`. Không có dòng ấy mà có `last exit reason` hoặc `last terminating signal` → `biDung: true`. Trên
  máy thu (macOS 27) tiến trình bị hệ thống dừng hiện `last exit reason = …` và mất hẳn dòng mã thoát; chưa thấy dòng `last terminating signal`
  ở nhãn nào, nên nhận cả hai.
- Thiếu `state` hoặc `runs`; hay `xong > 0` mà không có mã lẫn lý do → `null` (không đo được).

- [ ] **Step 1: Test đỏ**, mỗi ô một assert, tên ô trong thông điệp:
  - Ma trận E1: mã 0, 1, 143, bị dừng · đang chạy với `runs` tăng → `null` · tăng 3 → một kết cục · không đổi → `null` · 5→0 và `(never exited)` → `null` ·
    5→1 mã 1 → `do` · 5→1 mã 0 → `xanh` · 5→1 đang chạy → `null` · lần đọc đầu mã 1 → `do` · thiếu dòng `runs` → không đo được.
  - `docLaunchctl` chạy trên cả 23 mục của fixture: khác `null` hết.
  - Bảng 18 dòng so với bảng viết tay trong test (nhãn, tên, ngưỡng, mã không tính); hợp hai bảng đúng bằng `nhan-23.json`, không nhãn nào ở hai bảng; năm lý do khác rỗng.
- [ ] **Step 2:** chạy → FAIL (chưa có tệp). **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Chiều đỏ** qua hàm phụ `banDotBien(tep, sua)` trong tệp test (chép `scripts/lib/canh-bao` ra thư mục tạm, sửa chuỗi, ném lỗi khi
  chuỗi không đổi, import bản sửa): bỏ trừ lượt đang chạy → ô «đang chạy» đỏ; chỉ đặt lại mốc khi `runs` giảm → hai ô 5→1 có mã đỏ.
- [ ] **Step 6: Commit** `feat(ops): VH5 job hỏng thì báo — bảng job và kết cục lượt launchd (don-bao-dong-gia)`.

### Task 3: Phần nhật ký của lượt, deadlock, lỗi model (AC-5, AC-6)

Phục vụ E5, E6 · independent: false (cần Task 1; không phụ thuộc Task 2 về mã) · verify: `node --test --test-name-pattern '^VH5-AC-(5|6) thuần' scripts/canh-bao-job.test.mjs`

**Files:** Create `scripts/lib/canh-bao/nhat-ky-luot.mjs`; Test cùng tệp test.

**Interfaces (Produces):**
- `docKhoang(tep, tu: number|undefined, { tranByte = 8 MB }) => { chu: string, den: number, tron: boolean } | null`. Tệp ngắn hơn `tu` thì đọc
  từ 0; `tu` vắng thì đọc 2 MB cuối; `null` khi vắng hay không đọc được; `tron: false` khi phần mới vượt trần hoặc `tu` vắng mà tệp dài hơn 2 MB.
- `catLuot(ten, chu, dangChay) => { luot: string, phanSau: number }`: phần của lượt cuối ĐÃ XONG, và vị trí bắt đầu phần của lượt đang chạy (hết
  chuỗi khi không có). Cloud-sync cắt ở dòng mở lượt (`JOB STEP [cloud-sync] bước ha-bung-het-han ` hoặc `bước phụ: chạy lúc `);
  s03-nap-15phut cắt sau dòng `lượt nhanh: bỏ đọc gộp`; zalo-import cắt sau dòng `JOB STEP [zalo-import-daily] bước enrich-run `.
- `xetChu(luot: string, { ma, biDung, tron }) => { deadlock: boolean, chiModel: boolean, buocHong: Array<{ buoc, ma }>, buocXanh: string[] }`.

Luật `chiModel`, đủ cả:
- Bước hỏng = dòng `JOB STEP` mã khác 0 hợp với dòng `JOB FAIL`, chỉ đọc hai nhãn `[cloud-sync]`, `[zalo-import-daily]`. Mã 75 của
  `doc-gop-hang-ngay` không phải hỏng. Danh sách khác rỗng và nằm trọn trong `BUOC_MODEL`.
- Dấu model của từng bước: `doc-gop-hang-ngay` có `moi loi goi hong (` với số dòng ít nhất bằng số dòng `JOB FAIL [doc-gop-hang-ngay] bước hom-`;
  `mau-soat-cuon-chieu` có `doc-gop-s03 chay lỗi (mã`; `enrich-run` mã 3.
- Không có dấu DB: `deadlock detected`, `ECONNREFUSED`, `recovery mode`, `Connection terminated`, `terminating connection`.
- Không mã 4, 5. `biDung` sai, `tron` đúng, và `ma` bằng mã của một bước hỏng.

- [ ] **Step 1: Test đỏ** trên `fixtures/nhat-ky/`:
  - Deadlock: ba job × lượt có, không có, và deadlock nằm ở lượt trước.
  - Ma trận E6: 15 ô + 3 ô (het-tien mã 4, thiếu khoá mã 5, nhật ký không đọc được); đêm 16/12 thật → `chiModel: false`.
  - RF-1: hai bước con cùng hỏng mà chỉ một dòng `moi loi goi hong (` → `false`. RF-2: bước model hỏng, mã thoát 124 → `false`; bị dừng → `false`.
  - RF-4: chuỗi có lượt xong (deadlock) rồi phần đầu lượt đang chạy, và chiều ngược → deadlock về đúng lượt, cả ba job.
  - `docKhoang`: xoay tệp, tệp vắng, vượt trần, phần mới rỗng.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Chiều đỏ:** bỏ vế dấu DB → các ô DB và deadlock đỏ; `catLuot` trả cả đoạn → ô «deadlock ở lượt trước» đỏ.
- [ ] **Step 6: Commit** `feat(ops): VH5 job hỏng thì báo — đọc nhật ký của đúng lượt, deadlock và lỗi riêng của model (don-bao-dong-gia)`.

### Task 4: Chữ issue và runbook (AC-8)

Phục vụ E8 · independent: false (cần `TEN_JOB`, `BANG_JOB` của Task 2) · verify: `node --test --test-name-pattern '^VH5-AC-8 ' scripts/canh-bao-job.test.mjs`

**Files:** Modify `scripts/lib/canh-bao/soan.mjs`, `scripts/lib/canh-bao/so-viec.mjs`, `docs/ops/canh-bao-day.md`; Test cùng tệp test.

**Interfaces (Produces):** giá trị trong `do: Map` và việc của `lapViec` có thêm trường tuỳ chọn
`job?: { ma: number|null, biDung: boolean, tinHieu: number|null, lien: number, tu: ISO }`; `lapViec` chỉ chép sang việc `mo`, `nhac`.

Khuôn đóng thêm vào `KHUON_DONG` (tên chỉ từ `TEN_JOB`; khoá ngoài bảng như `job-fail:job-x` giữ chữ cũ của VH1):
- Tiêu đề `[canh-bao] Job nền thất bại — <tên>`.
- `Ngưỡng: <n> lượt đỏ liền`; ba job có đọc nhật ký thêm `, hoặc một lượt có deadlock`; cloud-sync thêm `, hoặc thước Đồng bộ cloud đỏ`; bước
  model: `Ngưỡng: hỏng từ hai lần, lần đầu và lần gần nhất cách nhau từ 20 giờ`.
- `Mã thoát: <số>` | `Mã thoát: bị hệ thống dừng` | `Mã thoát: bị hệ thống dừng (tín hiệu <số>)` | `Mã thoát: chưa có` (chỉ thước đỏ).
- `Lượt đỏ liền: <số>`; `Đỏ từ: <HH:MM DD/MM/YYYY> giờ VN (<ISO>)`.
- Tín hiệu thêm: `LAUNCHD`, `DEADLOCK`, `DONG-BO-CLOUD`, `BUOC-MODEL`.

- [ ] **Step 1: Test đỏ:** 21 tên × 3 việc = 63 gói, đếm được. Mỗi dòng khớp một khuôn; tiêu đề chứa đúng tên; `mo`, `nhac` đủ ba dòng số; `soat`
  trả rỗng; ngoài dòng Runbook không có `/`, `@`, tên miền; `docGoiTinWf` nhận cả 63. Đối chứng dương: đặt nhãn gốc của ba job S03, S06,
  S02 làm tên → `soat` chặn cả ba. Runbook có đủ 21 tên.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Runbook** thêm mục «Job hỏng»: bảng tên trong issue → job (ba job có tên nguồn thì viết «job ngày của S06») → việc cần làm; cách
  đóng issue (chờ lịch hoặc `launchctl kickstart`, lượt gõ tay không đóng); nghĩa của các dòng WARN mới.
- [ ] **Step 6: Chiều đỏ:** bản `soan` chép một dòng nhật ký vào thân → đỏ ở khuôn đóng.
- [ ] **Step 7: Commit** `feat(ops): VH5 job hỏng thì báo — chữ issue khuôn đóng và runbook (don-bao-dong-gia)`.

### Task 5: Gọi launchctl và lệnh thước

Phục vụ E1, E7 · independent: true (không dùng task nào) · verify: `node --test --test-name-pattern '^VH5-AC-(1|7) gọi lệnh' scripts/canh-bao-job.test.mjs`

Test đã ký `VH1-AC-9` quét `scripts/canh-bao-day.mjs` và mọi tệp trong `scripts/lib/canh-bao/`, cấm gọi lệnh nào khác `gh`. Hai lệnh mới vì
vậy nằm ở `scripts/canh-bao-day/`, cạnh hai tệp đã gọi `node` và `launchctl` (`cai-boc.mjs`, `cai.mjs`), kèm test tĩnh riêng (Hỏi-1).

**Files:** Create `scripts/canh-bao-day/goi-lenh.mjs`; Test cùng tệp test.

**Interfaces (Produces):** `taoGoiLenh({ launchctl = "launchctl", node = process.execPath, tepThuoc = <kho>/scripts/check-freshness.mjs, uid, env = process.env, tranLaunchctl = 3, tongLaunchctl = 10, tranThuoc = 20 })`
trả `{ lietKe(): string[]|null, inJob(nhan): string|null, thuoc({ log, bayGio }): { ma: number|null, ra: string, loi: string } }`.
- `lietKe` lọc `com.oneinvest.*` từ `launchctl list`; mã khác 0 hay quá giờ → `null`. Tổng thời gian mọi lời gọi `launchctl` vượt `tongLaunchctl` giây thì các lời
  gọi sau trả `null` ngay, để 18 lần treo không cộng thành cả phút.
- `thuoc` chạy `--chi-cloud-sync --now <ISO>` với `CLOUD_SYNC_LOG = log`, `WEBHOOK_URL = ""`. Tiến trình con không nhận `GH_TOKEN`.

- [ ] **Step 1: Test đỏ:** `launchctl` giả (tệp sh) cho danh sách, 113, treo → `null` trong trần; lệnh thước THẬT trên nhật ký cấy hai lượt hỏng → `ma` 1, dòng đỏ
  ở `loi`; `WEBHOOK_URL` trỏ máy chủ http chạy ở TIẾN TRÌNH RIÊNG (`spawnSync` chặn vòng lặp của tiến trình test) → 0 POST, đối chứng gọi thẳng lệnh thước → 1;
  lệnh giả in môi trường → không có `GH_TOKEN`. Tĩnh: tệp chỉ gọi hai lệnh, `launchctl` chỉ với `list` và `print`.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Chiều đỏ:** bỏ `WEBHOOK_URL: ""` → «thước gửi webhook»; thêm một lời gọi `launchctl kickstart` → test tĩnh đỏ.
- [ ] **Step 6: Commit** `feat(ops): VH5 job hỏng thì báo — gọi launchctl và lệnh thước, chỉ đọc (don-bao-dong-gia)`.

### Task 6: Xét job và nối vào lượt (AC-1 tới AC-7)

Phục vụ E1, E3, E4, E5, E6, E7 · independent: false (cần Task 2–5) · verify: `node --test --test-name-pattern '^VH5-AC-[1-7] ' scripts/canh-bao-job.test.mjs`

**Files:** Create `scripts/lib/canh-bao/xet-job.mjs`; Modify `scripts/canh-bao-day.mjs` (`luot`, `thamSo`, khối CLI), `scripts/lib/canh-bao/so-viec.mjs` (`docTrangThai` trả thêm `job`).

**Interfaces:**
- Produces: `xetJob({ goiLenh, trangThai, dangMo, bayGio, goc, cloudSyncLog, bang = BANG_JOB }) => { do: Map, warn: string[], khongXet: Set<string>, trangThaiMoi }`.
- Trạng thái `job` trong `state/canh-bao-day.json`: `{ job: { [ten]: { xong, lien: number|null, tu, ma, biDung, tinHieu, deadlock, vach } }, buoc: { [buoc]: { lien: number|null, tu, cuoi, ma } }, thuoc: { tu: ISO|null } }`.
  `lien: null` = chưa có kết cục nào từ lúc có trạng thái. Tệp cũ thiếu khoá thì đọc như trống.
- `chayLuot({ …, goiLenh })`: vắng thì KHÔNG đọc job, nên test cũ không chạm launchd của máy. CLI tạo `goiLenh` thật, trừ khi có `--gio-gia`: đồng hồ
  giả không đi với kết cục thật, và mọi test cũ gọi CLI để gửi đều truyền cờ ấy.

Luật:
- Đỏ: `lien += 1`, `tu` giữ giờ đỏ đầu, `deadlock` cộng dồn trong chuỗi. Xanh hay chỉ-lỗi-model: `lien = 0`, xoá `tu`, `deadlock`. Mã không tính: giữ nguyên, in
  `canh-bao: <tên> mã <n> — trạng thái đã biết, không tính`. Không đo được: giữ nguyên, WARN nêu tên, khoá vào `khongXet`.
- Khoá đỏ khi `lien ≥ nguong`, hoặc `deadlock`, hoặc issue đang mở mà `lien ≥ 1`. Issue đang mở mà `lien` là `null` → `khongXet` (RF-3).
- `vach` đặt ở cuối tệp khi job không chạy; khi đang chạy mà số lượt không đổi thì giữ; khi vừa có kết cục mà lượt kế đã chạy thì lấy `phanSau` của `catLuot`.
- Bước model: mỗi lượt xong đọc `buocHong`, `buocXanh`. Lượt chỉ lỗi model → `lien += 1`, `cuoi` = giờ đọc, WARN đúng khuôn E6. Bước mã 0 → `lien = 0`. Lượt không chạy bước
  ấy, hay lượt lỗi thật, thì không đổi. Khoá `job-fail:<bước>` đỏ khi `cuoi − tu ≥ 20 giờ`.
- Thước: `ma` 1 và stderr có dòng mở đầu `⚠️ Đồng bộ cloud: hỏng` → đỏ, thêm tín hiệu `DONG-BO-CLOUD`, `thuoc.tu` = lần đầu thấy. `ma` 0 và stdout mở đầu
  `Đồng bộ cloud: ổn` → hết. `ma` 0 và `Đồng bộ cloud: không đo được` → không mở; issue do thước mở (`thuoc.tu` khác null) thì giữ. Dạng khác, gồm `check-freshness: không chạy được` → WARN, giữ issue.
- Launchd xanh mà thước đỏ: `job.ma = null`, `lien` 0, `tu = thuoc.tu`.
- `lietKe` trả `null` → một WARN, mọi khoá job đang mở vào `khongXet`, không gọi `inJob` lần nào (RF-5). Nhãn ngoài hai bảng → một WARN nêu nhãn.
- Trong `luot`: hợp `do`, `warn`, `khongXet` của `xetJob` với của `xet`. Khoá `job-fail:*` thuộc bảng chỉ có trong `issueMo` thì gieo vào trạng thái như `khoa-luot-hong`. Lượt `--thu` không ghi.
  Không đổi chữ các dòng `DB_MAC_DINH` và khối «đổi kho»: hồ sơ khác đột biến đúng các chuỗi ấy.

- [ ] **Step 1: Test đỏ**, `goiLenh` giả trong bộ nhớ, `gh` giả là tệp sh:
  - E1 phần nối: lỗi 113 → WARN, issue còn mở; cùng lượt `launchctl` hỏng, S03 đứt vẫn mở khoá `s03`.
  - E3: 36 ca đếm được; hai job có mã không tính; hồi rồi đỏ lại → issue thứ hai.
  - E4: năm nhãn chưa bật đỏ 20 lượt → 0; cloud-sync cùng chuỗi → 1; `com.oneinvest.job-la` → đúng một WARN, 0 gói.
  - E5, E6 đủ các ô của `evals.yaml`, gồm mốc 19:59 và 20:00, hỏng một lần rồi tua 23:55, cloud-sync chạy kèm lệnh thước THẬT.
  - E7: bốn tổ hợp ra 1, 1, 1, 0; từng tín hiệu hết trước; không đo được; thoát 1 thiếu dòng, thoát 7, quá trần.
  - RF-3: xoá tệp trạng thái khi issue S09 còn mở, `runs = 0` → 0 mở, 0 đóng; rồi `runs = 1` mã 0 → 1 đóng.
  - RF-5: `launchctl` treo ở `list`, và treo chỉ ở `print` → lượt xong dưới 30 giây, khoá `s03` vẫn mở. Lỗi gửi: gói `mo` hỏng thì lượt sau gửi lại, chuỗi đỏ không mất.
- [ ] **Step 2:** chạy → FAIL. **Step 3:** cài. **Step 4:** chạy → PASS.
- [ ] **Step 5: Chiều đỏ:** `>=` thành `>` → 18 ca «bằng ngưỡng» đỏ; thêm job nạp S05 vào bảng → ca E4 đỏ gọi tên; so 20 giờ với giờ hiện tại → ô «hỏng một lần» đỏ.
- [ ] **Step 6: Hồi quy** trên M5 hay CI: `node --test scripts/canh-bao-day.test.mjs scripts/canh-bao-day/*.test.mjs scripts/cloud-sync-hong.test.mjs` → PASS, không sửa ca nào.
- [ ] **Step 7: Commit** `feat(ops): VH5 job hỏng thì báo — xét kết cục job trong lượt 5 phút (don-bao-dong-gia)`.

### Task 7: Ca S09 bảy ngày và phát lại 14 ngày (AC-2, AC-9)

Phục vụ E2, E9 · independent: false (cần Task 1, 6) · verify: `node --test --test-name-pattern '^VH5-AC-(2|9) ' scripts/canh-bao-job.test.mjs`

**Files:** Test `scripts/canh-bao-job.test.mjs` (thêm hàm phụ dựng `goiLenh` giả từ chuỗi lượt và giờ).

- [ ] **Step 1: E2** qua `chayLuot`, 2.016 lượt giả: 1 mở, 27 nhắc, 0 đóng; rồi `runs` 1 mã 0 → 1 đóng sau hai lượt. Đối chứng: cùng chuỗi qua khối `JOB FAIL` cũ thì đóng sau
  hai lượt. Chiều đỏ: coi `(never exited)` là hồi → «đóng khi lịch chưa chạy lại».
- [ ] **Step 2: E9** qua `chayLuot` mỗi 5 phút trong `cuaSo`: đúng bảng 8, 2, 1, 1, 1, tổng 13; cuối cửa sổ chỉ S09 còn mở. In riêng danh sách job có dữ liệu và job không có dữ liệu.
  - Lần hai với lệnh thước THẬT: nhật ký dựng dần theo giờ giả, `utimes` theo dòng cuối; chỉ gọi lại lệnh khi nhật ký đổi hoặc tuổi lượt cuối vượt mức 60 phút, còn lại dùng kết quả trước.
  - Ngưỡng 1 và 3 (không thước, gọi thẳng `xetJob` + `lapViec`): cloud-sync 23 và 3. Đối chứng thêm job nạp S05 → tổng khác 13.
- [ ] **Step 3:** Truyền sẵn `entries` để không đọc migration mỗi lượt. Đo thời gian cả tệp test; quá 5 phút thì tách ca E9 có thước, không giảm nhịp đọc. (Đã đo: `gh` giả bằng sh 5 ms, lệnh thước khoảng 35 ms mỗi lần.)
- [ ] **Step 4: Commit** `test(ops): VH5 job hỏng thì báo — ca S09 bảy ngày và phát lại 14 ngày (don-bao-dong-gia)`.

### Task 8: Chạy khô trên máy thu và hồ sơ áp (AC-10)

Phục vụ E10 · independent: false (cần Task 6) · verify: `node --check _acceptance/don-bao-dong-gia/rang/chay-kho.mjs`; chạy thật ở lượt chấm trên Mac mini

**Files:** Create `_acceptance/don-bao-dong-gia/rang/chay-kho.mjs`, `_acceptance/don-bao-dong-gia/ho-so-ap.md`.

- [ ] **Step 1: Viết `chay-kho.mjs`:** không có nhãn `com.oneinvest.*` → thoát 2 kèm lý do. Chạy `canh-bao-day.mjs --thu --goc <checkout chính> --trang-thai <bản chép>` từ worktree, `gh` giả đứng đầu PATH, `DATABASE_URL` trỏ
  cổng đóng (không thì lượt khô đọc bảng `ai_calls` ở `:5433`). Đếm đúng như `expected` của E10: 18 trên 18, dưới 30 giây, 0 lời gọi `gh`, tệp trạng thái thật không đổi. In số khoá đỏ.
- [ ] **Step 2: Chiều đỏ:** `launchctl` giả thoát 1 đứng đầu PATH → thoát 1 với «không đo được».
- [ ] **Step 3: `ho-so-ap.md`** đủ năm thứ. Lệnh áp: kéo `main` ở checkout chính. Số chạy khô: từ Step 1. Sao lưu: chép `state/canh-bao-day.json`. Lùi: PR đảo; bản cũ ghi lại tệp trạng thái không có khoá `job`,
  và issue `job-fail` còn mở vẫn nằm trong `dieuKien` nên bản cũ tự đóng sau hai lượt, ghi rõ để không ai tưởng job đã hồi. Kiểm sau: một lượt `--thu` và số issue nhãn `canh-bao`.
- [ ] **Step 4: Commit** `docs(acceptance): VH5 job hỏng thì báo — phép chạy khô và hồ sơ áp (don-bao-dong-gia)`.

---

Thứ tự: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8. Về mã, Task 1 và 5 độc lập nhau, Task 3 độc lập với Task 2, 4, 5. Task 2 tới 7 cùng ghi
`scripts/canh-bao-job.test.mjs` nên làm tuần tự, không chia nhiều worktree.

## AC → task → eval

| AC | Task | Eval |
|---|---|---|
| AC-1 kết cục từ launchd | 1, 2, 5, 6 | E1 |
| AC-2 lịch hỏng, lượt tay xanh | 6, 7 | E2 |
| AC-3 ngưỡng từng job | 2, 6 | E3 |
| AC-4 danh sách có tên | 1, 2, 6 | E4 |
| AC-5 deadlock | 1, 3, 6 | E5 |
| AC-6 lỗi riêng của model | 1, 3, 6 | E6 |
| AC-7 thước Đồng bộ cloud | 5, 6 | E7 |
| AC-8 nội dung issue | 4 | E8 |
| AC-9 phát lại 14 ngày | 1, 7 | E9 |
| AC-10 chạy khô, không đổi điều kiện cũ | 6, 8 | E10 |

## Rủi ro và câu cần người quyết

**Hỏi-1. Cho thêm một tệp ngoài vùng: `scripts/canh-bao-day/goi-lenh.mjs`.** Hợp đồng đòi không sửa ca test nào của VH1, mà ca `VH1-AC-9` cấm
mọi lệnh khác `gh` trong đúng thư mục hàng này được sửa. Đặt lệnh ở `scripts/canh-bao-day/` thì ca ấy còn xanh nhưng không soi tệp mới, nên tệp mới có test tĩnh riêng.
- Khuyến nghị: đồng ý, và thêm đường tệp này vào `paths` của E1 tới E7, E9, E10.
- Lối khác: nới danh sách lệnh trong `VH1-AC-9`, tức sửa một phép đo đã ký và sửa AC-10.

**Hỏi-2. Cloud-sync treo quá 60 phút có mở issue không?** Hợp đồng ghi job treo là ô bỏ, nhưng thước HT27 mà Mạnh đã ký lại đỏ ở ca này.
- Khuyến nghị: có, theo đúng chữ AC-7; sửa dòng ô bỏ thành «job treo, trừ cloud-sync». Lượt dài nhất từng có là 57 phút (04/12, trước khi có trần 25 phút), nên một lượt lành mà chậm có thể báo oan.
- Lối khác: lọc bỏ lượt treo ở bộ đẩy, khi đó hai nơi nói khác nhau.

**Hỏi-3. Cho chỉnh chữ ba phép đo, không đổi ngưỡng nào.**
- E1: thêm dòng `last exit reason` vào bốn dòng được giữ. Trên máy thu, tiến trình bị hệ thống dừng không có dòng mã thoát.
- E9: cửa sổ kết thúc ở lượt cloud-sync cuối đã xong; ngưỡng 1 và 3 đo khi tắt thước; dữ liệu có thêm mã và giây của bước `sync-cloud`; ghi rõ số 13 đo trên 8 job. Mười job còn lại chưa trích được
  kết cục từ nhật ký, nên «các job còn lại 0» là không có dữ liệu, không phải đã đo là 0.
- E10: `DATABASE_URL` trỏ cổng đóng để lượt khô không chạm DB.

Rủi ro đã biết, không cần quyết:
- **Hồ sơ đã ký bị cũ.** Sáu hồ sơ trỏ thẳng vào bộ đẩy phải ghim lại: `canh-bao-day-toi-nguoi`, `-khong-cam`, `-kho-rieng-nhan`, `-node-on-dinh`, `trien-khai-canh-bao-day`,
  `chuoi-ket-noi-gia-khong-bi-git-secrets-bat`. Vài chục hồ sơ khác có `paths` kiểu `scripts/**`; chạy lưới trước-gộp để biết con số thật trước khi xếp lượt ghim.
- **Mười job chưa có số nền.** Tuần đầu sau khi bật có thể có issue thật từ các job ấy. Lúc soạn (22/12) cả 18 job đang có mã 0 hoặc chưa chạy từ lúc khởi động, nên ngay lúc bật dự kiến 0 issue; Task 8 đo lại.
- **Nhãn của ba job mang tên nguồn thật** sẽ nằm trong `job.mjs` và fixture, như đang có ở `scripts/install-*`. Không vào issue. Nếu muốn dọn thì gộp vào đợt dọn tên nguồn chung.
- **Chưa kiểm được:** job bị `kill` bằng tín hiệu trực tiếp hiện ra sao trong `launchctl print` (chỉ thấy ca hệ thống dừng vì bộ nhớ, ở nhãn của Apple); bản workflow đang cài ở kho cảnh báo có đúng bằng bản trong kho này không (E8 đo trên bản trong kho).
