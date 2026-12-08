# dong-chuan-auth-fail (VHZ4) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bộ thu S08, S10, S16 in đúng một dòng `AUTH FAIL [S0x] <ISO>` ra stderr mỗi lượt hỏng xác thực, để bộ đẩy VH1 mở
issue `auth-fail-S0x` ngay.

**Architecture:** Một hàm chung `collector/src/core/auth-fail.ts`, gọi ở ba chỗ hỏng ngay trước lỗi đang ném; mã thoát CLI
không đổi. Bộ đọc VH1 không đổi. Probe xuyên lớp chạy CLI thật rồi bộ đọc VH1 thật trên đầu ra.

**Tech Stack:** TypeScript strict (collector, `node:test` trên `dist/`), Node `.mjs` cho probe.

**Spec:** `docs/superpowers/specs/2026-12-05-dong-chuan-auth-fail-design.md` · hợp đồng `_acceptance/dong-chuan-auth-fail/contract.md`
· evals `_acceptance/dong-chuan-auth-fail/evals.yaml`. Hỏi-1 = A (Mạnh 08/12): envelope `code ≠ 1` ở BẤT KỲ lời gọi nào của
lượt S08 cũng in dòng.

## Ai làm phần nào

- **Task 1–3 (mã collector): ZK**, giao qua LL. ZK làm ở worktree của mình, nhánh `zcode/zk-dong-chuan-auth-fail` tách từ đầu
  `feat/dong-chuan-auth-fail`, báo `tin XONG` kèm sha. P3 gộp nhánh ấy vào `feat/dong-chuan-auth-fail`.
- **Task 4–6 (probe): P3**, trên `feat/dong-chuan-auth-fail`, song song với ZK.

## Global Constraints

- Khuôn dòng: `AUTH FAIL [<mã>] <ISO UTC có Z>`, khớp `KHUON_AUTH_FAIL` (`scripts/lib/canh-bao/dieu-kien.mjs:24`); mã khớp `^S\d{2}$`.
- Dòng chỉ mang mã và giờ: không token, cookie, mã tài khoản, đường dẫn, tên miền nguồn.
- Ghi ra **stderr**, một dòng kết thúc `\n`; tối đa một dòng mỗi lượt mỗi nguồn.
- Mã thoát CLI giữ: S08 1 mọi lỗi; S10, S16 mất phiên 40, chặn 45, CAPTCHA (S10) 46.
- Giữ các biến cắm thử: `S08_TOKEN_FILE`, `S08_API_BASE`, `S08_EP_UNITS`, `S08_EP_CATALOG`, `S08_EP_DETAIL`, `S08_PROJECTS`,
  `S10_EGO_CMD`, `S10_BANG_HANG_BASE`, `S16_EGO_CMD`, `S16_BASE`, `S16_COOKIE_NAME`, `S16_THU_MUC`. Đầu ra bộ chạy trình duyệt
  trong không chuyển tiếp ra CLI.
- S02 (`nemAuthFail` ở `airdna-research.ts`) không đổi. Không gọi nguồn thật; không đọc `~/.oneinvest`.

## Review Focus

1. **Dòng in hai lần trong một lượt S08:** nhánh 401 ném rồi được bắt lại ở vòng ngoài (chi tiết dự án nuốt lỗi) — cờ trong
   lượt phải sống ở đối tượng lượt `collect`, không ở biến module (lượt thứ hai trong cùng tiến trình test vẫn in) (Task 2, ca
   «hai lượt liền cùng tiến trình mỗi lượt 1 dòng»).
2. **Ném trước khi in:** gọi `ghiAuthFail` sau `throw` hay trong `finally` sai chỗ làm mất dòng; dòng phải ra TRƯỚC khi lỗi rời
   hàm (E2, E3 đếm dòng ở mọi ca ném).
3. **`ctx.log` thay cho stderr:** `ctx.log` in stdout kèm tiền tố — dùng nó là sai kênh (E1 ca stdout = 0).
4. **Thông điệp lỗi cũ mang token:** lỗi «S08 API <status>» có thể kèm URL có token trong query; E5 đo toàn bộ stdout+stderr.
5. **Plist S10 ở `~/Library/LaunchAgents` khác bản trong kho:** E6 đọc plist thật hai thư mục; S10 không có bản trong
   `pipeline/cron/` (Task 6).

---

### Task 1 (ZK): Hàm chung (E1, AC-1)

**Files:** Create `collector/src/core/auth-fail.ts` · Test `collector/src/test/auth-fail.test.ts`

**Interfaces — Produces:**
- `dongAuthFail(ma: string, now: number = Date.now()): string` — ném `Error` nêu mã khi `!/^S\d{2}$/.test(ma)`.
- `ghiAuthFail(ma: string, now: number = Date.now(), ghi: (s: string) => void = (s) => process.stderr.write(s)): void` — gọi
  `ghi(dongAuthFail(ma, now) + "\n")` đúng một lần; mã sai thì ném trước khi gọi `ghi`.

- [ ] Test theo `expected` của E1 (ma trận 3 mã đúng × giờ `2026-12-05T12:00:00.000Z`, 4 mã sai `S8`, `s08`, `S080`, `''`;
  `KHUON_AUTH_FAIL` nạp động từ `scripts/lib/canh-bao/dieu-kien.mjs`; bắt `process.stderr.write`/`stdout.write`; hai đột biến
  chiều đỏ).
- [ ] Chạy `cd collector && npm run build >/dev/null && node --test dist/test/auth-fail.test.js` → đỏ; cài; chạy lại → xanh.
- [ ] Commit `feat(collector): hàm chung dòng AUTH FAIL (dong-chuan-auth-fail)`.

### Task 2 (ZK): S08 (E2, AC-2)

**Files:** Modify `collector/src/collectors/s08-danh-muc.ts` · Test `collector/src/test/s08-auth-fail.test.ts`

**Interfaces — Consumes:** `ghiAuthFail` (Task 1). Cho test tiêm bộ ghi: `collect` đọc bộ ghi stderr từ một tham số tuỳ chọn
hoặc bắt `process.stderr.write` trong test — ZK chọn, test đếm dòng trên bộ ghi bị bắt.

- [ ] Test 13 ca theo `expected` của E2 (máy chủ HTTP giả qua `S08_API_BASE`, tệp token tạm qua `S08_TOKEN_FILE`), cộng ca
  Review Focus 1 (hai lượt liền cùng tiến trình, mỗi lượt đúng 1 dòng), bốn đột biến chiều đỏ.
- [ ] Cài: cờ `daBao` trong lượt; in ở: token vắng/rỗng; HTTP 401 ở danh mục, quỹ căn, chi tiết; envelope `code !== 1` ở mọi
  lời gọi (Hỏi-1 A). Không in ở 403, 429, lỗi mạng. Nhánh ném hay nuốt giữ như cũ.
- [ ] Build + chạy E2 → xanh; chạy `node --test dist/test/s08-danh-muc.test.js` (test cũ) → xanh.
- [ ] Commit `feat(collector): S08 in AUTH FAIL khi hỏng token (dong-chuan-auth-fail)`.

### Task 3 (ZK): S10, S16 (E3, AC-3)

**Files:** Modify `collector/src/collectors/s10-bang-hang.ts`, `collector/src/collectors/s16-thuoc-tinh.ts` · Test
`collector/src/test/s10-s16-auth-fail.test.ts`

- [ ] Test 9 ô theo `expected` của E3 (bộ chạy giả qua `S10_EGO_CMD`, `S16_EGO_CMD` là script tạm thoát mã chỉ định), một
  đột biến chiều đỏ.
- [ ] Cài: nhánh bộ thu trong thoát 4 gọi `ghiAuthFail("S10"|"S16")` rồi ném lỗi `MAT_PHIEN` như cũ; mã khác không gọi.
- [ ] Build + chạy E3 và test cũ `s10-bang-hang`, `s16-thuoc-tinh` → xanh.
- [ ] Commit `feat(collector): S10, S16 in AUTH FAIL khi mất phiên (dong-chuan-auth-fail)`.

### Task 4 (P3): Probe CLI thật → bộ đọc VH1 (E4, AC-4, AC-6)

**Files:** Create `_acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs`

- [ ] Viết theo `expected` của E4: HOME tạm, thư mục snapshot tạm; năm lượt `node collector/dist/cli.js collect --city vn
  --source <id>` (S08 qua máy chủ giả 401, đếm lời gọi > 0; S10, S16 thoát 4; S10, S16 thoát 5); ghi stdout+stderr mỗi lượt
  vào tệp log job giả; `docTinHieu({ jobLogs, … vắng }, { bayGio, docAiCalls: null })` + `xet` thật; ba kiểm tập khoá và chiều
  đỏ tự kiểm (xoá dòng S10). Đường ID nguồn CLI lấy từ `collector/src/collectors/index` (không đoán).
- [ ] Chạy khi nhánh ZK đã gộp: `cd collector && npm run build >/dev/null && cd .. && node _acceptance/dong-chuan-auth-fail/probes/vh1-doc.mjs` → thoát 0.
- [ ] Commit `test(acceptance): probe CLI thật tới bộ đọc VH1 (dong-chuan-auth-fail)`.

### Task 5 (P3): Probe không lộ (E5, AC-5)

**Files:** Create `_acceptance/dong-chuan-auth-fail/probes/khong-lo.mjs` (dùng chung trợ giúp chạy CLI với Task 4 qua
`probes/_chung.mjs`).

- [ ] Viết theo `expected` của E5: bốn chuỗi canh; tám ca; hai nhóm assert (32 + 16); bảng ca × chuỗi; đối chứng dương bằng bản
  chép hàm in kèm token trong thư mục tạm (chép `collector/dist` sang tạm, vá `core/auth-fail.js` bản chép) → phải đỏ gọi tên
  `CANH-TOKEN-7f3a`.
- [ ] Chạy sau khi nhánh ZK gộp → thoát 0. Commit `test(acceptance): probe không lộ bí mật (dong-chuan-auth-fail)`.

### Task 6 (P3): Probe log job máy thu (E6, AC-7)

**Files:** Create `_acceptance/dong-chuan-auth-fail/probes/log-job-may-thu.mjs`

- [ ] Viết theo `expected` của E6: `timLogJob(<checkout chính>, [pipeline/cron, ~/Library/LaunchAgents])`; bộ đọc độc lập
  `StandardErrorPath` (khớp `<key>StandardErrorPath</key>\s*<string>(.*?)</string>`); chiều đỏ trên thư mục tạm chỉ có plist S08.
- [ ] Chạy ngay (chỉ đọc tệp, không phụ thuộc mã ZK): `node _acceptance/dong-chuan-auth-fail/probes/log-job-may-thu.mjs` → thoát 0.
- [ ] Commit `test(acceptance): probe log job máy thu (dong-chuan-auth-fail)`.

## Thứ tự

Task 1 → 2, 3 (ZK, tuần tự trong một nhánh). Task 6 ngay; Task 4, 5 viết song song, chạy sau khi gộp nhánh ZK. S4 chấm trên M5
theo cổng tải, trừ E6 (plist thật chỉ có ở Mac mini) — cùng câu hỏi chép tệp như VH4 E4, hỏi GS.
