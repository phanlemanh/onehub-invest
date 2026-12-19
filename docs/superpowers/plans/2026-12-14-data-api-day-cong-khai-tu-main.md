# PB39 đẩy công khai chỉ từ main — kế hoạch thi công

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans (feature-loop S3 tuần tự). Steps use checkbox (`- [ ]`) syntax.

**Goal:** `tools/sync-public.sh` đẩy ra hai kho công khai chỉ nội dung của main vừa fetch từ origin, có test node chứng điều đó và đỏ trên bản PB36.

**Architecture:** Script lấy MỘT sha `MAIN` từ `git fetch origin main` rồi đọc mọi thứ (cây data-api, `API_VERSION`, app, overlay) từ sha ấy; app và overlay dựng bằng `git archive`. Test dựng kho git giả trong thư mục tạm, chạy script thật (hoặc bản đột biến) và so kết quả với cây của `origin.git`.

**Tech Stack:** bash, git, tar, rsync; test `node:test` (Node ≥ 20), không phụ thuộc npm.

**Spec:** `docs/superpowers/specs/2026-12-14-data-api-day-cong-khai-tu-main-design.md` · hợp đồng `_acceptance/data-api-day-cong-khai-tu-main/contract.md` (đã duyệt 09:31Z 14/12).

## Global Constraints

- Không chạy `--lan-dau`, không đẩy thật; lượt test không mở kết nối mạng, không ghi vào kho thật.
- Địa chỉ mặc định giữ nguyên: `https://github.com/phanlemanh/vnre-data-api.git`, `https://github.com/phanlemanh/onehub-invest-app.git`; không thêm biến môi trường mới (Hỏi-2).
- HEAD khác main → cảnh báo, vẫn chạy (Hỏi-1).
- Thông điệp đỏ mở đầu đúng «PB39 ».
- Tệp test: `scripts/sync-public-nguon-main.test.mjs`; executor `executors.test.pb39_nguon_main`, `executors.script.pb39_ban_cu_do` (đã có trong `_acceptance/config.yaml`).
- Đường gốc kho suy từ `import.meta.url` của tệp test, không hardcode.

## Review Focus

1. Kho thật thay đổi ref trong lúc test vì phiên khác (fetch, commit ở worktree khác) — so trước/sau chỉ trên `refs/sync-public/*` và `git config --list --local`, không trên mọi ref (Task 1).
2. `git fetch origin main` của git mới cập nhật luôn `origin/main` cục bộ — đột biến «MAIN từ origin/main cục bộ» phải gỡ cả dòng fetch, không thì đột biến thành vô hại (Task 3).
3. Kho app giả có sẵn commit: `git add -A` trên cây mới phải ghi được cả tệp bị xoá so với lần đẩy trước — kho giả seed một tệp `cu-se-mat.txt` không có trên main, đòi nó vắng sau lượt (Task 1).
4. Thư mục tạm của script (`mktemp -d`) không bị dọn — không phải hành vi mới; không thêm dọn trong vòng này.
5. Môi trường CI không có danh tính git — mọi lệnh commit trong fixture và trong script chạy với `GIT_AUTHOR_*`/`GIT_COMMITTER_*` của lượt (Task 1).

---

### Task 1: Test đường đẩy, đỏ trên bản PB36

**Files:**
- Create: `scripts/sync-public-nguon-main.test.mjs`

**Interfaces:**
- Produces (cùng tệp, Task 3 dùng):
  - `dungKhoGia(opts?: {originChet?: boolean}) -> {tmp, origin, lam, pubData, pubApp, shimLog, mainSha, env}` — `env` là môi trường của lượt (xoá mọi `GIT_*` thừa kế, `HOME` tạm, `GIT_CONFIG_GLOBAL=/dev/null`, `GIT_CONFIG_NOSYSTEM=1`, `GIT_ALLOW_PROTOCOL=file`, `GIT_CONFIG_COUNT=2` hai dòng `url.file://<bare>.insteadOf=<địa chỉ thật>`, `PATH=<shim>:<PATH>`, danh tính commit).
  - `chayScript(kho, args: string[], shPath: string) -> {status, stdout, stderr}` — chép `shPath` vào `<lam>/tools/sync-public.sh`, `spawnSync('bash', ['tools/sync-public.sh', ...args], {cwd: lam, env})`, timeout 60 s.
  - `kiemChayKho(kho, r) -> string[]`, `kiemDayKho(kho, r) -> string[]`, `kiemFetchLoi(kho, r) -> string[]` — trả mảng lỗi, rỗng là đạt.
  - Hằng `SH = process.env.SYNC_PUBLIC_SH ?? join(GOC, 'tools/sync-public.sh')`.

Fixture (`dungKhoGia`): `origin.git` bare; clone `seed` commit main A: `data-api/src/contract/openapi.ts` (`export const API_VERSION = "1.0.0";`), `data-api/README.md`, `app/x.txt`, `app/.env.example`, `tools/public-overlay/app/src/lib/db.ts`, `tools/public-overlay/app/.env.overlay`; clone `lam` từ origin; `seed` đẩy main B (`API_VERSION = "1.0.1"`, sửa README và `app/x.txt`) — `lam` có `origin/main` = A; `lam` tạo `feat/chua-gop` từ A, commit sửa `data-api/README.md`, `API_VERSION = "9.9.9-CHUA_GOP"`, `app/x.txt`, `app/chi-nhanh.txt`, overlay `db.ts` — mọi chỗ mang `CHUA_GOP`; thêm tệp chưa commit `data-api/chua-luu.txt`, `app/chua-luu.txt`, `tools/public-overlay/app/chua-luu.txt` mang `CHUA_GOP`. `pubData.git`, `pubApp.git` bare, mỗi kho seed một commit trên main (`pubApp` có `cu-se-mat.txt`). `originChet: true` → `git -C lam remote set-url origin file:///khong-co/origin.git`. Shim `gh`, `curl`, `ssh`: `echo "$0 $*" >> "$SHIM_LOG"; exit 1`.

- [ ] **Step 1: Viết các ca**
  - `PB39-AC-1 chạy khô từ nhánh chưa gộp dựng cây main`: `chayScript(k, ['--chay-kho'], SH)`; `assert.deepEqual(kiemChayKho(k, r), [])`. `kiemChayKho` đòi: status 0; `rev-parse refs/sync-public/chay-kho^{tree}` == `git --git-dir=origin rev-parse main:data-api` (khác → «PB39 cây data-api khác main»); lời commit chứa `1.0.1` và không chứa `CHUA_GOP` (khác → «PB39 API_VERSION khác main»); stdout chứa `mainSha` (thiếu → «PB39 thiếu sha main trên stdout»); stdout chứa `cảnh báo` và `feat/chua-gop` (thiếu → «PB39 thiếu cảnh báo nhánh»); shim log rỗng (khác → «PB39 ra mạng: <dòng>»).
  - `PB39-AC-1 đứng main mới không cảnh báo`: `lam` checkout `main` rồi `git pull --ff-only`; chạy `--chay-kho`; đòi cây đúng và stdout không chứa `cảnh báo`.
  - `PB39-AC-1 origin không tới được thì dừng`: `dungKhoGia({originChet: true})`; `kiemFetchLoi` đòi status ≠ 0, `rev-parse -q --verify refs/sync-public/chay-kho` thất bại, stderr khớp `/does not appear to be a git repository|fatal: /` (khác → «PB39 fetch lỗi mà không dừng»).
  - `PB39-AC-2 đẩy thường tới hai kho giả chỉ nhận cây main`: chạy không cờ; `kiemDayKho` đòi: status 0; `pubData main^{tree}` == `main:data-api` (khác → «PB39 cây data-api khác main»), `pubData main^` == đầu seed (khác → «PB39 cha kho data-api sai»); tập (đường → băm blob) của `pubApp main` bằng tập kỳ vọng dựng từ `git ls-tree -r` của `main:app` phủ `main:tools/public-overlay/app`, bỏ đường khớp `/(^|\/)[^/]*\.env[^/]*$/` (lệch → «PB39 kho app lệch cây main: <đường>»; có tệp `.env` → «PB39 lọc .env hỏng: <đường>»); đối chứng dương: tập ls-tree của main CÓ `app/.env.example` và `.env.overlay` (assert trước, không thì «PB39 fixture thiếu tệp .env»); không blob nào của `pubApp main` chứa `CHUA_GOP`; `cu-se-mat.txt` vắng; lời commit app chứa `mainSha.slice(0,9)` (thiếu → «PB39 lời commit app thiếu sha main»); shim log rỗng.
  - Rào chung: `before` chụp `git -C GOC for-each-ref refs/sync-public` và `git -C GOC config --list --local`; `after` đòi giống hệt (khác → «PB39 ghi vào kho thật»).
- [ ] **Step 2: Chạy, thấy đỏ trên bản hiện tại (PB36)**
  Run: `node --test --test-reporter=spec scripts/sync-public-nguon-main.test.mjs`
  Expected: FAIL; ca AC-1 nhánh chưa gộp có «PB39 cây data-api khác main»; ca origin chết có «PB39 fetch lỗi mà không dừng» (bản PB36 chạy khô không fetch); ca AC-2 có «PB39 cây data-api khác main» và «PB39 kho app lệch cây main».
- [ ] **Step 3: Commit** — `test(tools): PB39 test đẩy công khai chỉ từ main (đỏ trên bản PB36)`.

independent: false · phục vụ E1, E2.

### Task 2: Sửa `tools/sync-public.sh`

**Files:**
- Modify: `tools/sync-public.sh` (dòng 27–32 nguồn, 58–71 mảnh app, chú thích đầu tệp)

**Interfaces:**
- Produces — các dòng nguyên văn mà đột biến của Task 3 nhắm, mỗi dòng có đúng một lần trong tệp:
  - `git fetch --quiet origin main`
  - `MAIN="$(git rev-parse 'FETCH_HEAD^{commit}')"`
  - `CAY="$(git rev-parse "$MAIN:data-api")"`
  - `PHIEN_BAN="$(git show "$MAIN:data-api/src/contract/openapi.ts" | sed -n 's/^export const API_VERSION = "\(.*\)";$/\1/p')"`
  - `git archive "$MAIN" app | tar -x -C "$TMP"`
  - `git archive "$MAIN" tools/public-overlay/app | tar -x -C "$OVL"`
  - `find "$TMP/app" -name '*.env*' -delete`

- [ ] **Step 1: Sửa** — đặt hai dòng fetch/MAIN ngay sau vòng đọc cờ, chạy ở mọi chế độ; in `nguồn: origin/main @ $MAIN`; HEAD khác `$MAIN` → `echo "cảnh báo: đang đứng <nhánh hoặc «HEAD tách»> @ <sha HEAD> — khác origin/main; vẫn đẩy cây của origin/main @ $MAIN"`. Mảnh app: `TMP` và `OVL` từ `mktemp -d`; archive app; overlay chỉ khi `git cat-file -e "$MAIN:tools/public-overlay/app"`, rồi `rsync -a "$OVL/tools/public-overlay/app/" "$TMP/app/"`; `find … -delete`; clone `https://github.com/phanlemanh/onehub-invest-app.git` như cũ; lời commit `sync từ monorepo onehub-invest @ ${MAIN:0:9}`. Chú thích đầu tệp nói nguồn là origin/main vừa fetch, `--chay-kho` fetch kho riêng nhưng không fetch kho công khai.
- [ ] **Step 2: Chạy test** — `node --test --test-reporter=spec scripts/sync-public-nguon-main.test.mjs` → PASS mọi ca của Task 1; `bash -n tools/sync-public.sh` → 0.
- [ ] **Step 3: Commit** — `fix(tools): PB39 sync-public dựng mọi thứ từ origin/main vừa fetch`.

independent: false (cần Task 1) · phục vụ E1, E2.

### Task 3: Đột biến chứng thước, probe bản PB36, tài liệu lệnh

**Files:**
- Modify: `scripts/sync-public-nguon-main.test.mjs`
- Create: `_acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh`
- Modify: `.claude/skills/sync-public/SKILL.md`

**Interfaces:**
- Consumes: `dungKhoGia`, `chayScript`, `kiemChayKho`, `kiemDayKho`, `kiemFetchLoi` (Task 1); các dòng nguyên văn (Task 2).
- Produces: `dotBien(ten: string, tu: string, thanh: string) -> string` (đường bản sao trong thư mục tạm; `tu` không có đúng một lần → ném «PB39 đột biến không áp: <ten>»).

- [ ] **Step 1: Ca `PB39-AC-3 đột biến đường lọt làm thước đỏ`** — bảng bảy dòng `{ten, tu, thanh, ca, thong_diep}`; mỗi dòng: dựng kho giả mới, chạy ca (`kiemChayKho` cho chạy khô, `kiemDayKho` cho đẩy thường, `kiemFetchLoi` cho origin chết) trên bản đột biến, đòi mảng lỗi có phần tử bắt đầu bằng `thong_diep`:
  - `cay-tu-head`: CAY dòng → `CAY="$(git rev-parse HEAD:data-api)"` · chạy khô · «PB39 cây data-api khác main»
  - `api-version-cay-lam-viec`: `git show "$MAIN:data-api/src/contract/openapi.ts" |` → `cat data-api/src/contract/openapi.ts |` · chạy khô · «PB39 API_VERSION khác main»
  - `app-cay-lam-viec`: archive app → `rsync -a --exclude '*.env*' app/ "$TMP/app/"` · đẩy · «PB39 kho app lệch cây main»
  - `overlay-cay-lam-viec`: archive overlay → `mkdir -p "$OVL/tools/public-overlay" && rsync -a tools/public-overlay/app/ "$OVL/tools/public-overlay/app/"` · đẩy · «PB39 kho app lệch cây main: tools…» hay đường overlay (`src/lib/db.ts`)
  - `bo-loc-env`: dòng find → `true` · đẩy · «PB39 lọc .env hỏng»
  - `fetch-loi-ve-head`: hai dòng fetch/MAIN → `git fetch --quiet origin main || true` + `MAIN="$(git rev-parse HEAD)"` · origin chết · «PB39 fetch lỗi mà không dừng»
  - `main-cuc-bo`: hai dòng fetch/MAIN → `MAIN="$(git rev-parse 'origin/main^{commit}')"` · chạy khô · «PB39 cây data-api khác main»
- [ ] **Step 2: Probe `ban-cu-do.sh`** — `set -euo pipefail`; gốc = `git rev-parse --show-toplevel`; `git show eb330d4cc5f3227129d3a0e4b14d211866ccafe6:tools/sync-public.sh` vào tệp tạm; `SYNC_PUBLIC_SH=<tệp tạm> node --test scripts/sync-public-nguon-main.test.mjs` → đòi mã ≠ 0 và đầu ra có «PB39 cây data-api khác main», không có «PB39 ra mạng» (sai → `echo "PB39 bản PB36 không đỏ"; exit 1`); rồi chạy không biến → đòi mã 0; in hai mã thoát.
- [ ] **Step 3: SKILL.md** — bước 1: nguồn đẩy là origin/main vừa fetch, đứng nhánh nào cũng được, script in sha main; bước 2: lệnh quét rò rỉ chạy trên `origin/main` (`git grep … origin/main -- data-api app`); tên kho `vnre-data-api`; bỏ dòng «force push subtree» đã cũ; `--lan-dau` cần lời riêng của Mạnh.
- [ ] **Step 4: Chạy** — `node --test --test-reporter=spec scripts/sync-public-nguon-main.test.mjs` → PASS; `bash _acceptance/data-api-day-cong-khai-tu-main/probes/ban-cu-do.sh` → 0, in «bản PB36: <mã ≠ 0> · bản sửa: 0».
- [ ] **Step 5: Commit** — `test(tools): PB39 đột biến đường lọt và probe bản PB36`.

independent: false · phục vụ E3, E4.
