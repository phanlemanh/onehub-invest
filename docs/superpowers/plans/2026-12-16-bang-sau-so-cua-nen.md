# BT1 bảng sáu số của nền — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một lệnh chỉ đọc `node scripts/ranh-gioi/sau-so.mjs` in sáu số của chặng 2 (ADR-0020), có mốc nền đo trên `main`, CI in số mà không đỏ.

**Architecture:** Một mô-đun `scripts/ranh-gioi/sau-so.mjs` vừa là lệnh vừa xuất các hàm đo (test gọi thẳng). Bảng luật, dấu hiệu, danh sách tệp thu ở `scripts/ranh-gioi/luat.json`. Nhập mã đọc bằng `ts.createSourceFile` (TypeScript mượn từ `app/node_modules`, rơi về checkout chính qua git common dir). Liệt tệp bằng `git ls-files` của gốc đo.

**Tech Stack:** Node 24 ESM, `node:test`, TypeScript 5.9 (mượn), bash cho các phép thử của evals.

**Spec:** `docs/superpowers/specs/2026-12-16-bang-sau-so-cua-nen-design.md` · hợp đồng `_acceptance/bang-sau-so-cua-nen/contract.md` (đã duyệt 16/12) · evals `_acceptance/bang-sau-so-cua-nen/evals.yaml`.

## Global Constraints

- Tên sáu số chép nguyên văn ADR-0020 §«Sáu số của chặng 2» (cột Số), đích chép cột Đích.
- Thoát 0 với mọi giá trị số; thoát 2 khi thước hỏng (`LoiThuoc`). `--ci` không bao giờ thoát khác 0.
- Lệnh không ghi tệp nào trừ `--ghi-moc`. JSON không mang giờ chạy; mọi danh sách sắp xếp.
- Không regex cho nhập mã; không nạp được TypeScript → `LoiThuoc`, không rơi về regex.
- Tài liệu và tên ca trong kho công khai dùng mã `S0x`, không tên nguồn thật.
- `ci-test.yml`: không `continue-on-error`, không `|| true`; giữ glob `scripts/*.test.mjs` của bước test.
- Tên ca test mở đầu `BT1-AC-<n> ` với số ca đúng bằng evals: AC-1 3 · AC-3 8 · AC-4 3 · AC-5 2 · AC-6 3 · AC-7 2 · AC-8 3.

## Review Focus

1. Tệp mã không phân tích được (cú pháp lạ) — vẫn đo, tệp đó vào `canh_bao`, không thoát 2. Ca trong Task 1.
2. Nhập trỏ tệp không có (đường hỏng, thư mục) — không đếm, không lỗi. Ca trong Task 1 (ca cạnh được phép kèm một đường không giải được).
3. Plist dạng đường tuyệt đối của máy khác (`/Users/x/dev/<kho>/scripts/…`) — khớp theo hậu tố đường tương đối có trong kho. Ca trong Task 2 (AC-6).
4. Thư mục ẩn cấp một (`.github`, `.claude`) có mã — không phải khối lạ (bỏ thư mục mở đầu bằng dấu chấm). Ca trong Task 1 (AC-4 khối lạ).
5. Chạy ở worktree không có `node_modules` — TypeScript lấy từ checkout chính. Ca cây thật trong Task 3 (AC-8).

---

### Task 1: bảng luật, bộ đọc nhập mã, số 4

**Files:** Create `scripts/ranh-gioi/luat.json`, `scripts/ranh-gioi/sau-so.mjs`, `scripts/ranh-gioi.test.mjs` · phục vụ E3, E5 · `independent: false`

**Interfaces — Produces:**
- `class LoiThuoc extends Error`
- `napLuat(tep?: string) → Luat` — mặc định `scripts/ranh-gioi/luat.json`; sai khuôn → `LoiThuoc`.
- `napTs(gocCongCu?: string) → ts` — thử `app/package.json` cạnh công cụ, rồi `<cha của git common dir>/app/package.json`.
- `docNhap(ts, tep: string, noiDung: string) → {duong, dong, chiKieu: boolean, dang: "import"|"export"|"import()"|"require"}[]`
- `doSauSo(goc: string, {luat, ts}) → KetQua` với `KetQua = {sha, luat_bam, so: Hang[6], chi_tiet: {so_2, so_3, so_4: {tep,dong,dich,canh}[], so_4_test, so_4_chi_kieu, so_6}, khoi_la: string[], canh_bao: string[]}`; `Hang = {so, ten, gia_tri, dich, trang_thai: "đo được"|"chưa có"|"chưa đo ở đây", ly_do?}`.

`luat.json` khoá: `khoi`, `tang` (khối → tầng), `duoc_phep` (bảng của bản thử), `ngoai_khoi` (`_acceptance`, `docs` kèm lý do), `mau_test` (`thu_muc`: test, tests, __tests__, __mocks__, fixtures, e2e; `duoi`: .test., .spec., .itest.), `goi_model` (`goi`: `@anthropic-ai/sdk`, `openai`, `ai`, tiền tố `@ai-sdk/`; `chuoi`: `/chat/completions`, `/v1/messages`, `api.anthropic.com`, `ai-gateway.vercel.sh`), `tep_thu` (sáu tên tệp), `buoc_thu` (`cli.js collect`, `npm run collect`), `so_luot_chay.bang: null`, `hop_dong_thu` (ba danh sách rỗng), `ten`/`dich` sáu số.

- [ ] Viết ca `BT1-AC-3 …` (8) và `BT1-AC-4 …` (3) trên kho mẫu git tạm (`mkdtemp`, `git init`, tệp viết trong test, `luat` thật): bốn dạng nhập +1 số 4 kèm `tep:dong → dich`; require qua biến `createRequire` +1; mỗi mẫu test khai một ca +1 `so_4_test`; `import type`/`export type … from` +1 `so_4_chi_kieu`; tên chứa «test» không khớp mẫu vẫn +1; chuỗi/chú thích/template/`path.join`/`createRequire(...)("…")` giữ; cạnh được phép và đường không giải được giữ; tệp cú pháp hỏng → `canh_bao`. AC-4: mỗi khối một tầng; năm cặp viết trong test vắng khỏi `duoc_phep`, cấy vào bản sao thì thông điệp gọi tên cặp và dòng ADR; thư mục `la/x.mjs` → `khoi_la` = `["la"]`, thư mục ẩn không vào.
- [ ] Chạy: `node --test --test-name-pattern "^BT1-AC-[34] " scripts/ranh-gioi.test.mjs` → đỏ (chưa có mô-đun).
- [ ] Viết `luat.json` và phần đọc/đếm số 4 của `sau-so.mjs` (giải đường như bản nháp: thêm đuôi, `.js`→`.ts`, `index.*`).
- [ ] Chạy lại → xanh 11 ca; phá thử: thay `docNhap` bằng regex theo dòng → ca chuỗi đỏ; hoàn lại.

### Task 2: số 1, 2, 3, 5, 6

**Files:** Modify `scripts/ranh-gioi/sau-so.mjs`, `scripts/ranh-gioi.test.mjs` · phục vụ E6, E7, E8 · `independent: false`

**Consumes:** `doSauSo`, `luat`.

- Số 2: tệp mã hay `.sh` trong khối, ngoài `agent/`, không test; mã: dấu hiệu chỉ trong nút chuỗi hay tên gói nhập; shell: dòng bỏ chú thích `#`.
- Số 3: tệp mang tên trong `tep_thu`, ngoài `collector/`; tên vắng → `canh_bao` «tệp thu đã khai không có: <tên>».
- Số 6: chuỗi trong `ProgramArguments` của `pipeline/cron/*.plist` giải ra tệp có trong kho (`__ROOT__/p` hay hậu tố `/p`); tệp đó (bỏ dòng chú thích) vừa có bước thu (tên tệp thu hay `buoc_thu`) vừa có `pipeline/<tệp có thật không phải tệp thu>`.
- Số 1: `so_luot_chay.bang` null → `0%`, «chưa có sổ lượt chạy»; khai mà không `db/migrations/*.sql` nào `CREATE TABLE [IF NOT EXISTS] [public.]<bang>` → `0%` cùng lý do; có → `gia_tri: null`, «chưa đo ở đây», «có sổ; cần DB máy thu, chưa đo ở đây».
- Số 5: ba danh sách khác rỗng và mọi đường có trong kho → «có»; khác → «chưa có» gọi tên thứ thiếu.

- [ ] Ca `BT1-AC-5` (2), `BT1-AC-6` (3, lịch chép từ `pipeline/cron/com.oneinvest.chotot.plist` dạng `__ROOT__` và `com.oneinvest.s08-danh-muc.plist` dạng tuyệt đối, chỉ đổi tên tệp lệnh), `BT1-AC-7` (2) → đỏ → viết → xanh → phá thử từng số (bỏ bước bỏ chú thích → ca chú thích đỏ).

### Task 3: lệnh, bảng chữ, JSON, mốc, CI

**Files:** Modify `scripts/ranh-gioi/sau-so.mjs`, `scripts/ranh-gioi.test.mjs` · phục vụ E1, E9 · `independent: false`

**Produces:** `inBang(kq) → string` (sáu dòng `| n | tên | giá trị | đích | trạng thái |`), `soMoc(kq, moc) → {so: [{so, truoc, sau}], them: {…}, bot: {…}}`, `inTomTatCi(kq, chenh) → markdown`; cờ `--json`, `--chi-tiet <n|test>`, `--so-moc`, `--ci`, `--goc <dir>`, `--ghi-moc`, `--luat <tệp>` (để thử thước hỏng).

- [ ] Ca `BT1-AC-1` (3: sáu dòng đúng thứ tự tên ADR — bảng tên viết trong test; `--json` cùng giá trị; `git status --porcelain` trước = sau) và `BT1-AC-8` (3: `--luat` hỏng + `--ci` → thoát 0, `::warning` gọi tên lỗi; không `--ci` → thoát 2; cây thật thoát 0 đủ sáu số) → đỏ → viết → xanh.
- [ ] Thêm bước vào job `scripts` của `.github/workflows/ci-test.yml` sau bước test: `name: sáu số của nền (chỉ đo)`, `run: node scripts/ranh-gioi/sau-so.mjs --ci`. Chạy `node scripts/check-ci-test.mjs` → xanh.

### Task 4: phép thử của evals

**Files:** Create `_acceptance/bang-sau-so-cua-nen/probes/{ca.sh,moc-lai.sh,so-hai-moc.mjs,moc-doi-chieu.mjs,cay-that.sh,ci-buoc.mjs}` · phục vụ E1–E9 · `independent: false`

- `ca.sh <n> <số ca>`: `node --test --test-reporter=tap --test-name-pattern "^BT1-AC-<n> "`; đỏ khi số ca đạt ≠ khai hoặc có ca đỏ.
- `moc-lai.sh`: worktree tạm ở `sha` của `moc-nen.json`; `so-hai-moc.mjs` so sáu số + bốn danh sách → «ĐẠT mốc lặp lại»; đối chứng: bản sao mốc đổi một mục số 4 → «LỆCH số 4», mã khác 0; hai lượt `--json` trên HEAD `cmp` → «ĐẠT cùng byte».
- `moc-doi-chieu.mjs`: mục lệch giữa `moc-nen.json` và `probes/moc-du-kien.json` cần dòng sổ chứa `moc-lech:<số>` và mục; thật → «ĐẠT đối chiếu dự kiến»; đối chứng thêm một mục → «LỆCH không lý do: số N · <mục>».
- `cay-that.sh`: worktree tạm ở HEAD; thêm `import "../app/src/lib/db.ts";` vào `pipeline/transform-media.mjs` → «ĐẠT số 4: N → N+1», mục mới trỏ tệp ấy; thay bằng chuỗi → «ĐẠT số 4 giữ N».
- `ci-buoc.mjs`: đọc job `scripts` dạng chữ; đúng một bước gọi `sau-so.mjs --ci`, sau bước có `cd app && npm ci`; chạy lệnh ấy với `GITHUB_STEP_SUMMARY` tạm → thoát 0, sáu dòng; trên worktree tạm cấy vi phạm → vẫn 0, số 4 tăng → «ĐẠT bước chỉ đo», «ĐẠT không đỏ khi số xấu».

### Task 5: mốc nền trên main

**Files:** Create `scripts/ranh-gioi/moc-nen.json` · phục vụ E2 · `independent: false`

- [ ] `git fetch origin`; worktree tạm ở `origin/main`; `node scripts/ranh-gioi/sau-so.mjs --goc <wt> --ghi-moc`; xoá worktree.
- [ ] `node _acceptance/bang-sau-so-cua-nen/probes/moc-doi-chieu.mjs`; mục lệch → dòng sổ `moc-lech:<số>` kèm lý do (không sửa mốc cho khớp).
- [ ] Commit.
