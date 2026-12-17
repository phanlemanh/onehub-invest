# VH1b trien-khai-canh-bao-day Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bộ cài lịch 5′ (launchd), bọc token, workflow kho riêng tư cho bộ đẩy cảnh báo VH1, kèm hồ sơ áp và runbook.

**Architecture:** Ba tệp mã dưới `scripts/canh-bao-day/` (`cai.mjs`, `cai-boc.mjs`, `cai-xu-ly.mjs`) + một YAML workflow (`cai-workflow.yml`);
mọi lời gọi `launchctl`/`plutil`/`gh` qua bộ chạy tiêm được; test một tệp `cai.test.mjs` khối «VH1b-AC-n». Không sửa `scripts/canh-bao-day.mjs`,
`scripts/lib/canh-bao/**`.

**Tech Stack:** Node 24 ESM, `node:test`, `plutil` (macOS), GitHub Actions (`repository_dispatch`, `gh` trên runner).

**Spec:** `docs/superpowers/specs/2026-12-01-trien-khai-canh-bao-day-design.md` · hợp đồng `_acceptance/trien-khai-canh-bao-day/contract.md`.

## Global Constraints

- Bắt đầu S3 chỉ sau khi PR #636 (VH1) gộp; rebase nhánh lên main trước Task 1.
- Nhãn `com.oneinvest.canh-bao-day`, `StartInterval` 300, log `<ROOT>/pipeline/logs/canh-bao-day.log`, token `~/.config/onehub/canh-bao-day.token` 0600,
  biến `CANH_BAO_TOKEN_TEP` (đường), `GH_TOKEN` chỉ cho tiến trình con.
- Mã thoát bọc: 5 = token vắng / quyền khác 0600 / chủ khác; còn lại = mã của con.
- Workflow: `on.repository_dispatch.types: [canh-bao]`, `permissions: {issues: write, contents: read}`, `concurrency: canh-bao-${{ github.event.client_payload.khoa }}`.
- Test không chạm `~/Library/LaunchAgents` thật, không gọi GitHub, không chạm Zalo/OpenClaw (luật 8).
- Không in giá trị token ở bất kỳ nhánh nào.

## Review Focus

- Đường node tuyệt đối không có (`process.execPath` trong worktree khác máy thu) → `ve` dùng `--node <đường>` khi khai, mặc định `process.execPath` (Task 1).
- `~/Library/LaunchAgents` chưa tồn tại trên HOME tạm → `cai` tạo thư mục (Task 1).
- Tệp token có dòng xuống cuối → bọc cắt khoảng trắng hai đầu trước khi đặt `GH_TOKEN` (Task 2).
- Gói `nhac` đến khi issue đã đóng tay → tạo issue mới (bảng thiết kế) (Task 3).
- Hai gói `mo` song song cùng khoá → `concurrency` của workflow; test xu-ly chỉ chứng tuần tự (Task 3, giới hạn khai ở AC-5).

---

### Task 1: `cai.mjs` — vẽ, cài, gỡ, kiểm; ca AC-1, AC-2

**Files:**
- Create: `scripts/canh-bao-day/cai.mjs`, `scripts/canh-bao-day/cai.test.mjs`
- independent: false · phục vụ E1, E2

**Interfaces:**
- Produces: `vePlist({ root, node, home }): string`; `chay(lenh, argv, { root, home, uid, boChay, nhanh })` với `boChay(cmd: string, args: string[]) →
  { status, stdout }`; lệnh con `ve | cai | go [--xoa-token] | kiem | xuat-workflow --dich <dir>`; `TEN = "com.oneinvest.canh-bao-day"`.
- Bộ chạy giả cho test: `taoBoChayGia()` → `{ boChay, so: Array<[cmd, args]> }`.

- [ ] **Step 1: Ca thất bại** — `VH1b-AC-1 plist` ma trận 9 khoá viết trước (Label, StartInterval 300, RunAtLoad true, ProgramArguments [node,
  `<ROOT>/scripts/canh-bao-day/cai-boc.mjs`], WorkingDirectory, StandardOutPath, StandardErrorPath, EnvironmentVariables đúng hai khoá, không sentinel);
  `plutil -lint` thật trên tệp tạm; `chiều đỏ VH1b-AC-1` (bản chép `vePlist` thay 300 → 600) gọi «StartInterval». `VH1b-AC-2` bốn ca như hợp đồng
  (cai, cai lần hai, go, go --xoa-token) + bốn ca từ chối (`worktree`, `nhánh`, `token vắng`, `quyền token`) với sổ `launchctl` giả rỗng.
- [ ] **Step 2: Chạy** `node --test --test-name-pattern 'VH1b-AC-(1|2) ' scripts/canh-bao-day/cai.test.mjs` → FAIL.
- [ ] **Step 3: Viết `cai.mjs`** — plist dựng bằng chuỗi XML có thoát `&<>`; nhánh đọc `git -C <root> rev-parse --abbrev-ref HEAD` qua `boChay`;
  thứ tự `cai`: kiểm → ghi 0600 → `plutil -lint` → `launchctl bootout gui/<uid> <plist>` (bỏ qua lỗi) → `launchctl bootstrap gui/<uid> <plist>`.
- [ ] **Step 4: Chạy lại** → PASS.
- [ ] **Step 5: Commit** `feat(ops): VH1b bộ cài lịch 5′ cho bộ đẩy cảnh báo`.

### Task 2: `cai-boc.mjs` — bọc token; ca AC-3

**Files:**
- Create: `scripts/canh-bao-day/cai-boc.mjs`; Modify: `scripts/canh-bao-day/cai.test.mjs`
- independent: false · phục vụ E3

**Interfaces:**
- Produces: `chayBoc({ tepToken, conPath, argv, env, ghiLog }): Promise<number>` (mã thoát); khi chạy trực tiếp: `tepToken =
  process.env.CANH_BAO_TOKEN_TEP`, `conPath = <ROOT>/scripts/canh-bao-day.mjs`, `argv = process.argv.slice(2)`.
- Consumes: không.

- [ ] **Step 1: Ca** — con giả (tệp `.mjs` tạm) ghi `{ token: process.env.GH_TOKEN, argv }` ra tệp rồi thoát theo biến; ma trận mã 0/3/4 → bọc trả
  0/3/4; argv `["--goc","X","--trang-thai","Y","--thu"]` → con nhận đúng mảng; ba ca từ chối (vắng, quyền 0644, chủ khác qua `statSync` giả) →
  5, con không chạy (tệp dấu không có); sentinel không có trong stdout/stderr/log của mọi ca; `chiều đỏ VH1b-AC-3` (bản chép bỏ argv) gọi «argv».
- [ ] **Step 2: Chạy** pattern `'VH1b-AC-3 '` → FAIL. **Step 3:** viết `cai-boc.mjs` (`spawn` với `stdio: "inherit"`, env = env cha + `GH_TOKEN`).
  **Step 4:** PASS. **Step 5: Commit** `feat(ops): VH1b bọc token cho bộ đẩy`.

### Task 3: `cai-xu-ly.mjs` — bộ xử lý của workflow; ca AC-4

**Files:**
- Create: `scripts/canh-bao-day/cai-xu-ly.mjs`; Modify: `scripts/canh-bao-day/cai.test.mjs`
- independent: false · phục vụ E4

**Interfaces:**
- Produces: `docGoiTinWf(json): GoiTin` (cùng khuôn `docGoiTin` của `scripts/lib/canh-bao/gui.mjs`, viết lại tự chứa — không import kho này);
  `xuLy(goiTin, { gh })` với `gh(args: string[], input?) → stdout`; chạy trực tiếp đọc `GITHUB_EVENT_PATH`, `GITHUB_REPOSITORY`.
- Consumes (chỉ test): `docGoiTin` từ `scripts/lib/canh-bao/gui.mjs`.

- [ ] **Step 1: Ca** — `VH1b-AC-4 việc × issue` 6 ô viết trước (mo/nhac/dong × có/không) với `gh` giả giữ danh sách issue; `hai gói mo cùng khoá → 1
  issue`; mười ca lệch khuôn tên theo hợp đồng, mỗi ca thoát 1 và 0 lời gọi `gh`; `docGoiTin và bộ đọc workflow cùng kết quả từng ca` trên cùng
  bộ 10 lệch + 6 hợp lệ; chiều đỏ (bản chép bỏ tra issue mở) gọi «1 issue».
- [ ] **Step 2–4:** FAIL → viết (`gh label create canh-bao --force`, `gh issue list --label canh-bao --state open --json number,body`, `gh issue create`,
  `gh issue comment`, `gh issue close`) → PASS. **Step 5: Commit** `feat(ops): VH1b bộ xử lý gói tin của workflow kho riêng tư`.

### Task 4: `cai-workflow.yml` + `xuat-workflow`; ca AC-5

**Files:**
- Create: `scripts/canh-bao-day/cai-workflow.yml`; Modify: `scripts/canh-bao-day/cai.mjs` (lệnh `xuat-workflow`), `cai.test.mjs`
- independent: false · phục vụ E5

- [ ] **Step 1: Ca** — đọc YAML bằng `yaml` của `app/node_modules` (mượn như `pg`); khẳng định kích, quyền, concurrency, chỉ `secrets.GITHUB_TOKEN`; chiều
  đỏ (`contents: write`) gọi tên quyền; `xuat-workflow --dich <tmp>` ghi `.github/workflows/canh-bao.yml` và `.github/canh-bao/xu-ly.mjs` băm bằng nguồn,
  sổ `boChay` không có `git`.
- [ ] **Step 2–4:** FAIL → viết YAML (`actions/checkout@v4` sparse `.github/canh-bao`, `actions/setup-node@v4` node 24, `node .github/canh-bao/xu-ly.mjs`
  với `GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}`) → PASS. **Step 5: Commit** `feat(ops): VH1b workflow kho riêng tư mở/nhắc/đóng issue`.

### Task 5: Diễn tập đầu-cuối trong giả lập; ca AC-6

**Files:**
- Modify: `scripts/canh-bao-day/cai.test.mjs`
- independent: false · phục vụ E6

- [ ] **Step 1: Ca** — gốc kho tạm chép `scripts/canh-bao-day.mjs` + `scripts/lib/canh-bao/**` + `pipeline/lib/tier-a-guard.mjs` (và phụ thuộc) của kho
  thật; log khuôn VH1 lấy từ fixture của `scripts/canh-bao-day.test.mjs` (không tự dựng khuôn); `cai` → đọc `StartInterval` từ plist trong HOME tạm →
  vòng lượt bọc với `--gio-gia` tăng đúng nhịp ấy; `gh` giả: `api …/dispatches` chuyển gói vào `xuLy` với `gh` issue giả; khẳng định lượt xanh 0 gói,
  1 issue mở và (giờ mở − giờ cấy) ≤ 35′, đóng sau hai lượt hồi, `go` sạch; in `StartInterval=<n> phut=<m>`; chiều đỏ (plist 3600) gọi «35′».
- [ ] **Step 2:** chạy pattern `'VH1b-AC-6 '` → PASS (sửa Task 1–3 nếu đỏ). **Step 3: Commit** `test: VH1b diễn tập đầu-cuối trong giả lập`.

### Task 6: Runbook và hồ sơ áp; AC-7

**Files:**
- Create: `docs/ops/canh-bao-day.md`, `_acceptance/trien-khai-canh-bao-day/ho-so-ap.md`
- independent: false · phục vụ E7

- [ ] **Step 1: Viết runbook** — Mạnh tạo token fine-grained (chỉ `phanlemanh/onehub-coord`; Contents đọc-ghi, Issues chỉ đọc, Metadata chỉ đọc), cất
  `~/.config/onehub/canh-bao-day.token` 0600; ZV cài (`node scripts/canh-bao-day/cai.mjs cai`), kiểm (`kiem`), gỡ (`go`, `--xoa-token`), thu hồi trên
  GitHub. Không câu nào giao token cho agent.
- [ ] **Step 2: Viết hồ sơ áp** — năm thứ; lệnh kiểm sau = bốn bước diễn tập, bước (2)–(3) giữa `launchctl bootout` và `cai` lại; người thực thi ZV
  qua tin GIAO của LL khi có lời Mạnh.
- [ ] **Step 3: Commit** `docs(ops): VH1b runbook và hồ sơ áp bộ đẩy cảnh báo`.
