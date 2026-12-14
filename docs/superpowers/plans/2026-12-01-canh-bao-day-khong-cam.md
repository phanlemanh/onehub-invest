# VH1c canh-bao-day-khong-cam — Kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (native, tuần tự — bốn task nối interface của nhau).
> Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bộ đẩy cảnh báo không còn tự câm khi hạ tầng của chính nó hỏng: thiếu `state/` thì tự tạo, lỗi khoá thì chạy không khoá và
báo thành điều kiện `khoa-luot-hong`, hai lượt sát nhau không cùng gửi, lượt chỉ trả khoá của mình.

**Architecture:** Tách khoá lượt ra `scripts/lib/canh-bao/khoa-luot.mjs` (`layKhoa`/`traKhoa`, chiếm khoá cũ qua khoá chiếm `.chiem`).
`chayLuot` gọi nó; lỗi khoá khác EEXIST đi thành tín hiệu `khoaLuot` vào bảng điều kiện như mọi điều kiện VH1 (sổ việc, khuôn đóng,
soát tầng A). `ghiTrangThai` lỗi thì thành dòng + mã 5, không ném.

**Tech Stack:** Node ≥ 22, `node:fs` đồng bộ, `node:test`; `gh` giả của harness VH1.

**Spec:** `_acceptance/canh-bao-day-khong-cam/contract.md` (AC-1..7) + `_acceptance/canh-bao-day-khong-cam/design.md`;
evals `_acceptance/canh-bao-day-khong-cam/evals.yaml` (E1–E7, khoá `executors.test.vh1c_*`).

## Global Constraints

- Ranh giới tệp: `scripts/canh-bao-day.mjs`, `scripts/canh-bao-day.test.mjs`, `scripts/lib/canh-bao/**`, `_acceptance/canh-bao-day-khong-cam/**`.
- `KHOA_CU_PHUT = 15` (so `>=`: tuổi 900000 ms là cũ; 899000 ms là mới). Không đổi bảng điều kiện cũ, kênh gửi, `JOB_BAT`.
- Tên test mang tiền tố `VH1C-AC-<n> ` (có dấu cách) — khoá `vh1c_*` lọc bằng `--test-name-pattern 'VH1C-AC-<n> '`.
- Dòng nguyên văn: `canh-bao: LỖI KHOÁ <code> — chạy không khoá` (dòng đầu), `canh-bao: LỖI GHI TRẠNG THÁI <code>`,
  `canh-bao: lượt trước còn chạy — bỏ lượt này` (giữ nguyên chữ VH1).
- Mã thoát 5 = khoá lượt hỏng (vẫn chạy không khoá) hoặc ghi trạng thái hỏng, chỉ khi lượt không có mã nặng hơn (3, 4).
- Issue `khoa-luot-hong`: khuôn đóng, chỉ tên điều kiện, giờ, mã lỗi (`^[A-Z0-9]+$`) — không đường dẫn.
- Không cài lịch, không gọi GitHub thật, không Zalo/OpenClaw. Test chạy trong thư mục tạm, không DB.

## Review Focus

1. Trạng thái không ghi được trong lượt lỗi → sau khi khoá lành, issue `khoa-luot-hong` vẫn phải đóng (sổ việc chỉ đóng khoá có trong
   trạng thái cũ) — Task 3 gieo khoá từ issue đang mở; test ở Task 3 Step 1 (ô «hồi đóng»).
2. Lượt chạy dưới root/ACL làm `chmod 0555` không chặn ghi → ca EACCES xanh giả — Task 3 test tự kiểm «ghi thử thất bại» trước khi
   assert, không thì `t.skip` gọi tên lý do.
3. `.chiem` của lượt chiếm chết kẹt mãi → mọi lượt sau nhường vĩnh viễn — Task 1 test: `.chiem` tuổi ≥ 15′ bị xoá và lượt đó nhường,
   lượt kế lấy được.
4. Tiến trình thật bị giết giữa lượt (SIGKILL) để lại khoá → lượt 15′ sau phải chiếm được — phủ bởi AC-4 đầu-cuối (khoá tuổi 20′).
5. Ca VH1 cũ «hai lượt chồng nhau» (tệp khoá rỗng mtime = bây giờ) vẫn nhường — Task 4 chạy trọn tệp.

---

### Task 1: Khoá lượt `khoa-luot.mjs`

**Files:**
- Create: `scripts/lib/canh-bao/khoa-luot.mjs`
- Test: `scripts/canh-bao-day.test.mjs` (thêm ca VH1C-AC-3/4/5/6 mức hàm)

**Interfaces:**
- Produces: `export const KHOA_CU_MS = 15 * 60000`;
  `export function layKhoa(tep: string, o?: { bayMs?: number, sauXetCu?: () => void, trongChiem?: () => void }):
  { giu: true, fd: number, ino: number } | { giu: false, ly_do: "dang-chay" } | { giu: false, ly_do: "loi", ma: string, loi: string }`;
  `export function traKhoa(tep: string, k: ReturnType<typeof layKhoa>): void` (chỉ đóng fd + xoá khi `k.giu` và `statSync(tep).ino === k.ino`).

- [ ] **Step 1: Viết test thất bại** — trong thư mục tạm, gọi thẳng `layKhoa`:
  - `VH1C-AC-4 biên 15′00″`: tạo khoá, `utimesSync` mtime = T; `layKhoa(tep, { bayMs: T + 900000 })` → `giu === true`; ô `14′59″`:
    `bayMs: T + 899000` → `ly_do === "dang-chay"`, `statSync(tep).ino` không đổi. Thông điệp ô đỏ gọi tên `15′00″`.
  - `VH1C-AC-5 (a)`: khoá cũ; `sauXetCu` của A gọi `layKhoa` cho B (B phải `giu`); A → `dang-chay`; ino tệp = `B.ino`.
  - `VH1C-AC-5 (b)`: A, B cùng thấy khoá cũ (móc `sauXetCu` của A chạy trọn B); `trongChiem` của A gọi C → đếm `giu` trong {B, C} ≤ 1;
    sau cùng `readdirSync` không có `*.chiem`; tệp khoá có ino của lượt đang giữ.
  - `.chiem` tuổi ≥ 15′ (Review Focus 3): lượt gặp nó → `dang-chay` và `.chiem` đã xoá; lượt kế → `giu`.
  - `VH1C-AC-6`: A giữ (ino x); test `renameSync` khoá đi rồi tạo tệp mới (ino y); `traKhoa(tep, A)` → tệp còn, ino = y.
    Đối chứng: không ai chiếm → `traKhoa` xoá tệp.
  - Lỗi: đường có đoạn là TỆP → `{ ly_do: "loi", ma: "ENOTDIR" }`; thư mục thiếu → `giu` (mkdir tự tạo).
- [ ] **Step 2:** `node --test --test-name-pattern 'VH1C-AC-[456] ' scripts/canh-bao-day.test.mjs` → FAIL (module chưa có).
- [ ] **Step 3: Cài `layKhoa`/`traKhoa`** đúng thứ tự của design.md: `mkdirSync(dirname, {recursive:true})` trong try rỗng (bỏ lỗi để
  `openSync` trả mã gốc) → `openSync(tep,"wx")` (thành công: ghi `pid giờ`, nhớ `fstatSync(fd).ino`) → EEXIST: xét tuổi bằng
  `o.bayMs ?? Date.now()`; `< KHOA_CU_MS` → nhường; cũ → `o.sauXetCu?.()` → `openSync(tep+".chiem","wx")` (EEXIST: `.chiem` cũ ≥ 15′ thì
  `unlinkSync` nó; cả hai nhánh nhường; lỗi khác → `loi`) → `o.trongChiem?.()` → `stat` lại: vắng → bước mở; ino khác hoặc tuổi mới →
  trả chiếm, nhường; vẫn khoá cũ → `unlinkSync(tep)` → `openSync(tep,"wx")` (EEXIST → nhường) → `finally` đóng + xoá `.chiem`.
  Lỗi khác EEXIST ở bất kỳ bước nào → `{ giu:false, ly_do:"loi", ma: e.code ?? "UNKNOWN", loi: e.message }`.
- [ ] **Step 4:** cùng lệnh → PASS.
- [ ] **Step 5:** commit `feat(canh-bao): khoá lượt tách riêng, chiếm khoá cũ qua khoá chiếm (VH1c)`.

### Task 2: `chayLuot` dùng khoá mới; ghi trạng thái không ném

**Files:**
- Modify: `scripts/canh-bao-day.mjs:35-60` (`chayLuot`), `:62-123` (`luot`, phần ghi trạng thái)
- Modify: `scripts/lib/canh-bao/so-viec.mjs:59-64` (`ghiTrangThai`: `mkdirSync` trong try rỗng)
- Test: `scripts/canh-bao-day.test.mjs`

**Interfaces:**
- Consumes: `layKhoa`, `traKhoa` (Task 1).
- Produces: `chayLuot` truyền `o.khoaLuot = { loi: <code> | null }` vào `luot`; `export const MA_KHOA_HONG = 5` từ
  `scripts/canh-bao-day.mjs` (Task 3, 4 đọc hằng này, không viết số tay).

- [ ] **Step 1: Test thất bại (đầu-cuối qua `hopCat`)**:
  - `VH1C-AC-1`: `trangThai` trỏ `<d>/state/trang-thai.json`, thư mục `state` chưa có, s03 đỏ → assert TRƯỚC: tệp trạng thái tồn tại và
    `docTrangThai` đọc lại được, `r.ma === 0`, không dòng `LỖI KHOÁ`; SAU: đúng 1 dispatch `mo` khoá `s03`, không dòng
    «lượt trước còn chạy». Đối chứng: `state` có sẵn → cùng kết quả. Thông điệp đỏ: `thiếu thư mục state: …`.
  - `VH1C-AC-3`: khoá có sẵn mtime = bây giờ − 14′59″ (`utimesSync`) → `ma 0`, dòng «lượt trước còn chạy», `goi().length === 0`,
    ino + `mtimeMs` không đổi.
  - `VH1C-AC-4` đầu-cuối: khoá tuổi 20′ → đúng 1 `mo s03`; sau lượt không còn `*.lock`, `*.chiem`.
  - `VH1C-AC-5 (c)`: 20 cặp `spawn(process.execPath, ["scripts/canh-bao-day.mjs", "--goc", …, "--home", …, "--trang-thai", …,
    "--gio-gia", …])` cùng hộp cát, `kich-ban.json` `treoMs: 400`, PATH đầu là thư mục gh giả, rào: hai tiến trình chờ tệp `di` rồi
    mới chạy → mỗi cặp đúng 1 stdout có «lượt trước còn chạy» và đúng 1 dispatch `mo s03` (mỗi cặp hộp cát mới).
- [ ] **Step 2:** `node --test --test-name-pattern 'VH1C-AC-[1345] ' scripts/canh-bao-day.test.mjs` → FAIL (AC-1 ra «lượt trước còn chạy»).
- [ ] **Step 3:** `chayLuot`: `const k = o.boQuaKhoa ? null : layKhoa(tepKhoa)`; `dang-chay` → trả `{ma:0, dong:[«lượt trước còn chạy»]}`
  như cũ; `loi` → `dong.push("canh-bao: LỖI KHOÁ <ma> — chạy không khoá")` trước mọi dòng khác, chạy `luot` với
  `khoaLuot: { loi: k.ma }`; giữ → `khoaLuot: { loi: null }`; `finally` → `traKhoa(tepKhoa, k)` (bỏ `rmSync` vô điều kiện và `rmSync`
  trước `openSync`). `luot`: bọc `ghiTrangThai` trong try → `dong.push("canh-bao: LỖI GHI TRẠNG THÁI <code>")`, `ma = Math.max(ma, 5)`
  chỉ khi `ma === 0`; cuối lượt có `khoaLuot.loi` và `ma === 0` → `ma = MA_KHOA_HONG`.
- [ ] **Step 4:** cùng lệnh → PASS; `node --test --test-name-pattern 'VH1-AC-' scripts/canh-bao-day.test.mjs` → PASS (không hồi quy).
- [ ] **Step 5:** commit `fix(canh-bao): lượt không câm khi thiếu state/, không xoá khoá của lượt khác (VH1c)`.

### Task 3: Điều kiện `khoa-luot-hong`

**Files:**
- Modify: `scripts/lib/canh-bao/dieu-kien.mjs` (`xet`: `t.khoaLuot?.loi` → `ra.set("khoa-luot-hong", { nguon: null, tinHieu: ["KHOA-LUOT"], ma: loi })`)
- Modify: `scripts/lib/canh-bao/soan.mjs` (`TEN_DIEU_KIEN["khoa-luot-hong"] = "Khoá lượt bộ đẩy cảnh báo hỏng"`,
  `NGUONG_CHU["khoa-luot-hong"] = "khoá lượt không mở được vì lỗi khác «đã có lượt khác»"`, thêm `"KHOA-LUOT"` vào `TU_TIN_HIEU`,
  `khoa-luot-hong` vào `RE_KHOA`, dòng khuôn mới `^Mã lỗi: [A-Z0-9]+$` và `soan` in `Mã lỗi: <ma>` khi `viec.ma` khớp `^[A-Z0-9]+$`)
- Modify: `scripts/lib/canh-bao/so-viec.mjs` (`lapViec` chép `v.ma` vào việc `mo`/`nhac`)
- Modify: `scripts/canh-bao-day.mjs` (`luot`: `tinHieu.khoaLuot = o.khoaLuot`; gieo khoá — xem Step 3)
- Test: `scripts/canh-bao-day.test.mjs`

**Interfaces:**
- Consumes: `o.khoaLuot`, `MA_KHOA_HONG` (Task 2).
- Produces: khoá điều kiện `"khoa-luot-hong"`; trường `ma?: string` trên `Viec`.

- [ ] **Step 1: Test thất bại — `VH1C-AC-2` ma trận viết trước**, hai ô (a) đoạn `state` là TỆP → `ENOTDIR`; (b) `state` có sẵn rồi
  `chmodSync(0o555)` → `EACCES` (trước assert: thử `writeFileSync` vào đó, ghi được thì `t.skip("chạy với quyền vượt chmod")` —
  Review Focus 2; `after` trả quyền 0o755). Mỗi ô: `dong[0]` khớp `/^canh-bao: LỖI KHOÁ (ENOTDIR|EACCES) — chạy không khoá$/`; đúng 1
  `mo s03`; đúng 1 `mo khoa-luot-hong` có dòng `Mã lỗi: <mã>` và thân không chứa `h.d`; có dòng `LỖI GHI TRẠNG THÁI <mã>`;
  `r.ma === MA_KHOA_HONG`; không dòng «lượt trước còn chạy»; không ném. Lượt lỗi thứ hai → 0 `mo` mới. Khôi phục (xoá tệp chặn / chmod
  0o755) rồi hai lượt liền → đúng 1 dispatch `dong khoa-luot-hong` (Review Focus 1). Ca AC-3 (khoá mới) → không `mo khoa-luot-hong`.
  Thêm ca VH1-AC-4 cũ chạy lại khuôn đóng trên việc `khoa-luot-hong` (mỗi dòng khớp `KHUON_DONG`).
- [ ] **Step 2:** `node --test --test-name-pattern 'VH1C-AC-2 ' scripts/canh-bao-day.test.mjs` → FAIL.
- [ ] **Step 3:** cài phần Files ở trên. Gieo trong `luot`, sau khi có `issueMo` và trước `lapViec`: với khoá `khoa-luot-hong` có trong
  `issueMo` mà vắng trong `trangThai.dieuKien` → thêm `{ mo: true, moLuc: luc, baoCuoi: luc, hoiLien: 0, nguon: null }` vào bản sao
  trạng thái cũ (chỉ khoá này: lượt lỗi khoá thường không ghi được trạng thái; mồ côi chung của khoá khác là OOS-1).
- [ ] **Step 4:** cùng lệnh → PASS; `VH1-AC-4`, `VH1-AC-5` → PASS (soát tầng A vẫn chạy trên gói `khoa-luot-hong`).
- [ ] **Step 5:** commit `feat(canh-bao): lỗi khoá lượt thành điều kiện khoa-luot-hong (VH1c)`.

### Task 4: Khai mã thoát 5, hồi quy trọn tệp, chiều đỏ

**Files:**
- Modify: `scripts/canh-bao-day.mjs:8` (chú thích mã thoát thêm `· 5 khoá lượt hỏng (vẫn chạy không khoá) hoặc ghi trạng thái hỏng`)
- Test: `scripts/canh-bao-day.test.mjs`

- [ ] **Step 1: Test `VH1C-AC-7`**: đọc đầu `scripts/canh-bao-day.mjs`, rút dòng `// Mã thoát:`, assert có mục `${MA_KHOA_HONG} ` —
  thông điệp đỏ `mã thoát 5 chưa khai`.
- [ ] **Step 2:** sửa chú thích; `node --test scripts/canh-bao-day.test.mjs` → mọi ca VH1-AC-* và VH1C-AC-* PASS.
- [ ] **Step 3: Chiều đỏ của evals** (chạy tay trên bản sao tạm, không commit): bỏ `mkdirSync` trong khoá → E1 đỏ đúng thông điệp;
  `traKhoa` xoá vô điều kiện → E3/E6 đỏ; `>` thay `>=` → ô `15′00″` đỏ; bỏ móc `.chiem` (dời mù) → E5(b) đỏ; xoá mục mã 5 → E7 đỏ.
  Ghi kết quả vào `_acceptance/canh-bao-day-khong-cam/decisions.jsonl` một dòng `fix` stage S3.
- [ ] **Step 4:** chạy bảy khoá `vh1c_*` trong `_acceptance/config.yaml` → PASS; `/verify` phạm vi `scripts/`.
- [ ] **Step 5:** commit `test(canh-bao): khai mã thoát 5, hồi quy VH1 (VH1c)`; contract `status: implemented`.
