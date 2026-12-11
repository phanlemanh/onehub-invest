# dead-man-ngoai-may (VH4) Implementation Plan

Duyệt kế hoạch (Cổng 1.5): đã duyệt — Mạnh «VH4 kế hoạch: duyệt» 09/12 (sổ gate1.5, kế hoạch ở fbc32253).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Một job GitHub Actions 30′ đọc ba giá trị tổng hợp của `ops_heartbeat` qua route chỉ-đọc mới bằng token máy
`ops:dead-man`, mở đúng một issue `canh-bao` ở `phanlemanh/onehub-coord` khi máy thu ngừng đẩy (> 90′) hay S03 đứt (> 60′),
tự đóng khi hồi.

**Architecture:** `pipeline/lib/ops-flow.mjs` thêm `health.downSince` (định nghĩa trùng `chuoiDownTu` của VH1). Route
`GET /api/v1/ops/dead-man` chọn đúng ba trường. `scripts/lib/dead-man.mjs` là bảng điều kiện thuần (một bản ngưỡng);
`scripts/dead-man.mjs` đọc route, đọc issue mở, mở/đóng bằng `gh`. Workflow chỉ `schedule` + `workflow_dispatch`.

**Tech Stack:** Next.js route (TypeScript strict), Node ≥ 22 `.mjs` chỉ `node:*` (chạy trên runner GitHub không `npm ci`),
`node:test`, `gh` CLI, `js-yaml` mượn từ `app/package.json` cho test workflow.

**Spec:** `docs/superpowers/specs/2026-12-05-dead-man-ngoai-may-design.md` · hợp đồng `_acceptance/dead-man-ngoai-may/contract.md`
· evals `_acceptance/dead-man-ngoai-may/evals.yaml`.

## Global Constraints

- Ngưỡng: `dm-facts` khi `pushed_at` vắng hoặc tuổi > **90′**; `dm-s03` khi facts tươi ∧ `connected === false` ∧ `down_since`
  cũ hơn **60′**. Hai số nằm ở MỘT hằng `NGUONG_DM` của `scripts/lib/dead-man.mjs`.
- Khoá issue: `dm-facts`, `dm-s03`, `dm-doc-hong`. Thân issue mở đầu đúng `canh-bao-khoa: <khoá>\n`; nhãn `canh-bao`; kho mặc
  định `phanlemanh/onehub-coord` (dùng lại `KHO_MAC_DINH`, `NHAN` của `scripts/lib/canh-bao/gui.mjs`).
- Route trả đúng `{ pushed_at: string|null, s03: { connected: boolean|null, down_since: string|null } }` — chọn từng trường,
  không chép payload.
- Route xác thực bằng `kiemTokenMay(req, "ops:dead-man")` (bearer chung → 403). Không migration.
- Script và lib dead-man chỉ import `node:*` hoặc đường tương đối; chỉ spawn `ghBin`/`"gh"`; không in token ở đâu.
- Workflow: `on: { schedule: [{cron: "*/30 * * * *"}], workflow_dispatch: {} }`, `permissions: {}`, job `if: vars.DEAD_MAN_BAT == '1'`,
  `timeout-minutes: 5`, `concurrency`; secrets chỉ ở `env:` của bước `node scripts/dead-man.mjs`.
- Không DB trên Mac mini khi không giữ s4: E1 chỉ chạy trên M5 (GS: hàng này chạy M5 theo cổng tải). Không sửa
  `pipeline/push-ops-facts.mjs`, không sửa khuôn `ingest`.
- Commit theo Conventional Commits, chữ UI/comment domain tiếng Việt, kết thúc bằng trailer Co-Authored-By của phiên.

## Review Focus

1. **Lượt chấm ghi vào cây:** E1 sinh `scripts/fixtures/dead-man-than.json`; nếu test ghi tệp khi chạy thường, lượt S4 thành
   «cây đổi trong lượt chấm». Test chỉ SO; ghi lại chỉ khi `DM_GHI_FIXTURE=1` (Task 3).
2. **Token lọt vào thông điệp lỗi:** `fetch` hay `gh` ném lỗi có thể chép header/URL; mọi chuỗi ra ngoài đi qua `che(token)`
   thay token bằng `***` (Task 4, ca riêng trong E3).
3. **Bản tin cũ chưa có `downSince`:** payload trên cloud trước lượt đẩy đầu sau gộp → route trả `down_since: null`, không 500,
   `dm-s03` không mở (Task 3 ca «payload thiếu health»; Task 2 ô `null`).
4. **`connected` là chuỗi hay số trong jsonb lạ:** route chỉ nhận boolean thật, còn lại `null`; `down_since` chỉ nhận chuỗi ISO
   parse được (Task 3 ca «payload sai kiểu»).
5. **Lưới 30′ bỏ sót chuỗi S03 61–89′:** chuỗi bắt đầu ngay sau một lượt có thể kết thúc trước khi một lượt thấy tuổi > 60′.
   Đếm độc lập của E4 là số chuỗi ≥ 61′ (hợp đồng); dữ liệu thật hiện cho 6 = 6, nhưng probe in thêm dòng «chuỗi lưới không
   thấy» để lệch hiện ra có tên thay vì một con số sai (Task 6).

---

### Task 1: `health.downSince` trong ops-flow (E2)

**Files:**
- Modify: `pipeline/lib/ops-flow.mjs:16-72` (`parseLog`)
- Test: `pipeline/lib/ops-flow-down-since.test.mjs` (mới)

**Interfaces:**
- Produces: `parseLog(text, { now })` → `health.downSince: string|null` (ISO như dòng log, cùng chuỗi `ts`), các khoá cũ
  không đổi. Bằng `docTinHieu(...).tinHieu.heartbeat.chuoiDownTu?.toISOString() ?? null` của VH1 trên cùng log.

- [ ] **Step 1: Viết test** `pipeline/lib/ops-flow-down-since.test.mjs`: năm bản log theo khuôn dòng thật
  (`2026-12-04T11:48:00.000Z heartbeat zalouser DOWN accs=…`, `… up in:1m ago`): «toàn up», «up rồi chuỗi DOWN», «DOWN xen
  up», «không heartbeat», «up cuối sau chuỗi DOWN». Mỗi ca ghi log vào thư mục tạm, chạy `parseLog` và `docTinHieu({heartbeat:
  tep}, { bayGio: <sau dòng cuối>, docAiCalls: null })`, assert `health.downSince === (chuoiDownTu?.toISOString() ?? null)`
  và assert `connected` đúng giá trị mong đợi viết sẵn từng ca (true, false, false, null, true). Ca «up rồi chuỗi DOWN» assert
  thêm `downSince` bằng giờ dòng DOWN ĐẦU chuỗi (hằng viết tay). Chiều đỏ trong cùng tệp: một bản `downSinceCuoi` (lấy DOWN
  cuối) chạy trên ca chuỗi DOWN phải KHÁC `chuoiDownTu` — ca tên «đối chứng: lấy DOWN cuối thì lệch».
- [ ] **Step 2: Chạy** `node --test pipeline/lib/ops-flow-down-since.test.mjs` → đỏ ở `downSince` undefined.
- [ ] **Step 3: Cài** trong `parseLog`: duyệt các dòng heartbeat theo thứ tự (cùng bộ lọc `includes(" heartbeat ")` và mốc
  `ts` hợp lệ như `connected`); dòng có `" up "` → `downSince = null`; dòng khác → gán `ts` nếu đang `null`. Khởi tạo
  `downSince: null` trong object `health`.
- [ ] **Step 4: Chạy** test Task 1 → xanh; chạy `node --test pipeline/scripts/soat-tang-a.test.mjs` (thuần) → xanh.
- [ ] **Step 5: Commit** `feat(pipeline): ops-flow thêm health.downSince (dead-man-ngoai-may)`.

### Task 2: Bảng điều kiện thuần (E3 phần ma trận, AC-4)

**Files:**
- Create: `scripts/lib/dead-man.mjs`
- Test: `scripts/dead-man.test.mjs` (mới; Task 4 thêm ca chuỗi lượt vào cùng tệp)

**Interfaces:**
- Produces:
  - `NGUONG_DM = Object.freeze({ factsPhut: 90, s03Phut: 60 })`
  - `KHOA_DM = Object.freeze({ facts: "dm-facts", s03: "dm-s03", docHong: "dm-doc-hong" })`
  - `docThan(json: unknown) → { pushedAt: Date|null, connected: boolean|null, downSince: Date|null }`; ném `LoiKhuon` khi
    thiếu khoá, thừa khoá, sai kiểu.
  - `xet({ than, bayGio: Date, issueMo: Set<string> }) → { do: Set<string>, boQua: Set<string>, tuoiPhut: number|null, s03Phut: number|null }`
    — `do` = khoá thoả điều kiện; `boQua` = khoá trong `do` bị bỏ vì issue VH1 cùng sự cố đang mở (`facts-cu` → `dm-facts`,
    `s03` → `dm-s03`).

- [ ] **Step 1: Viết ma trận** «AC-4 xet» trong `scripts/dead-man.test.mjs`: mảng ô viết trước, mỗi ô một assert `deepEqual`
  trên `[...do]` và `[...boQua]`: tuổi 89, 90 → `[]`; 91 → `["dm-facts"]`; vắng `pushed_at` → `["dm-facts"]`; facts tươi + S03
  `false` 59′ → `[]`, 61′ → `["dm-s03"]`; `null` → `[]`; `true` → `[]`; facts 91′ + S03 `false` 61′ → `["dm-facts"]`; issue VH1
  `facts-cu` mở + tuổi 91 → do `["dm-facts"]`, boQua `["dm-facts"]`; `s03` mở + S03 61′ → boQua `["dm-s03"]`. Assert số ô ==
  số assert. Ca «ngưỡng một chỗ»: đọc nguồn `scripts/lib/dead-man.mjs` và `scripts/dead-man.mjs`, số `90`/`60` dạng literal
  chỉ xuất hiện trong khối `NGUONG_DM`. Ca `docThan`: thừa khoá `payload` → ném, thông điệp gọi tên khoá; `connected: "false"`
  → ném.
- [ ] **Step 2: Chạy** `node --test scripts/dead-man.test.mjs` → đỏ (module chưa có).
- [ ] **Step 3: Cài** `scripts/lib/dead-man.mjs` theo Interfaces. Tuổi tính phút thực (không làm tròn) — so `> 90`, `> 60`.
- [ ] **Step 4: Chạy** lại → xanh.
- [ ] **Step 5: Commit** `feat(scripts): bảng điều kiện dead-man (dead-man-ngoai-may)`.

### Task 3: Route `GET /api/v1/ops/dead-man` (E1, AC-1, AC-2)

**Files:**
- Create: `app/src/app/api/v1/ops/dead-man/route.ts`
- Create: `app/tests/dead-man-route.test.tsx`
- Create: `scripts/fixtures/dead-man-than.json`

**Interfaces:**
- Consumes: `kiemTokenMay` (`app/src/lib/token-may.ts`), `pool` (`app/src/lib/db`), `parseLog` (Task 1), `chuoiDownTu` qua
  `docTinHieu` (VH1).
- Produces: `GET(req: Request): Promise<Response>`; `export const dynamic = "force-dynamic"`. Không dòng → 200 với ba `null`.

- [ ] **Step 1: Viết test** theo khuôn `app/tests/so-lenh.test.tsx`: lược đồ cloud tạm `dm_app_<pid>` (`dungCloud` + `chay091`),
  `OPS_API_TOKEN` thử, `public` chụp trước/sau không đổi. Ca:
  - «AC-1 bảng bảy ca»: không header 401 · `Bearer x` (sai dạng) 401 · token lạ 401 · token thu hồi 401 · token `ops:pull` 403
    · bearer chung 403 · token `ops:dead-man` 200 — mỗi ca một assert trạng thái.
  - «AC-1 token dead-man không mở cửa khác»: cùng token gọi `GET` của coverage và `POST` của ingest → status ∈ {401, 403}.
  - «AC-2 chỉ ba trường»: ghi `ops_heartbeat` payload đầy đủ, cấy `real_name` đọc từ `public.source_registry` của DB lượt
    (client `TEST_DATABASE_URL_ADMIN`) vào `s03.groups[0].name`, `zaloGroups[0]`, `sourceRuns[0].note`; GET → `Object.keys`
    đúng `["pushed_at","s03"]`, `Object.keys(s03)` đúng `["connected","down_since"]`, kiểu đúng; `guardValues(than, entries)`
    ra `[]`. Đối chứng cùng fixture: `chonTruong` thay bằng hàm trả nguyên payload → assert «khoá thừa: …» gọi tên khoá và
    `guardValues` > 0.
  - «AC-2 payload thiếu health» → 200, `connected: null`, `down_since: null`. «payload sai kiểu» (`connected: "false"`,
    `downSince: "hôm qua"`) → `null`, `null`.
  - «AC-2 chuỗi trọn»: log viết sẵn có chuỗi DOWN → `parseLog` thật → POST ingest thật (bearer chung) với
    `{ pushedAt, health }` → GET → `down_since === chuoiDownTu.toISOString()`, `connected === false`; thân so `deepEqual` với
    `scripts/fixtures/dead-man-than.json` (sau khi thay `pushed_at` bằng mốc cố định của log). Chỉ GHI tệp khi
    `DM_GHI_FIXTURE=1`; chạy thường mà lệch thì đỏ «fixture lệch — chạy lại với DM_GHI_FIXTURE=1». Đối chứng: route đọc
    `payload.health.down_since` (sai khoá) → ca đỏ.
- [ ] **Step 2: Không chạy DB trên Mac mini.** Kiểm cú pháp: `cd app && npx tsc --noEmit`. Lượt chạy E1 đầu tiên là ở M5
  (`cd app && bash ../db/db-thu.sh oneinvest_suite_dm --chay node --import tsx --test --test-concurrency=1 tests/dead-man-route.test.tsx`).
- [ ] **Step 3: Cài route**: `kiemTokenMay(req, "ops:dead-man")`; `SELECT pushed_at, payload #> '{health}' AS health FROM
  ops_heartbeat WHERE id = 'primary'`; hàm `chonTruong(row)` trả đúng ba giá trị (boolean thật, chuỗi ISO `Date.parse` hữu
  hạn, `pushed_at` `toISOString()`), header `cache-control: no-store`.
- [ ] **Step 4: Viết fixture** `scripts/fixtures/dead-man-than.json` đúng thân mong đợi của ca chuỗi trọn (E1 trên M5 xác nhận).
- [ ] **Step 5: Commit** `feat(api): route dead-man chỉ đọc ba giá trị (dead-man-ngoai-may)`.

### Task 4: Script `scripts/dead-man.mjs` (E3, AC-5, AC-6)

**Files:**
- Create: `scripts/dead-man.mjs`
- Modify: `scripts/dead-man.test.mjs` (thêm ca chuỗi lượt)

**Interfaces:**
- Consumes: `docThan`, `xet`, `KHOA_DM`, `NGUONG_DM` (Task 2); `KHO_MAC_DINH`, `NHAN` (`scripts/lib/canh-bao/gui.mjs`).
- Produces: `chayLuot({ url, token, kho = KHO_MAC_DINH, ghBin = "gh", bayGio = new Date(), tranMs = 20000, ghEnv = process.env, ghi = console.log }) → Promise<{ ma: 0|1|2, viec: Array<{ khoa, viec: "mo"|"dong"|"giu" }> }>`.
  `ma` 2 = kho không riêng tư (không create); 1 = gh hỏng; 0 = còn lại (kể cả route hỏng — đã mở `dm-doc-hong`). Chạy trực
  tiếp: đọc `DEAD_MAN_URL` (mặc định `https://onehub-invest.vercel.app/api/v1/ops/dead-man`), `DEAD_MAN_TOKEN`; thiếu token
  → thoát 2 «thiếu DEAD_MAN_TOKEN».

- [ ] **Step 1: Viết ca** trong `scripts/dead-man.test.mjs` với route giả (máy chủ `node:http` cục bộ trả thân từ
  `scripts/fixtures/dead-man-than.json`, chỉ đổi giờ) và `gh` giả (khuôn `GH_GIA` của `scripts/canh-bao-day.test.mjs`, thêm
  `issue create` → đẩy issue mở, `issue close <n>` → đóng; `issue list --json number,body`):
  - «AC-5 dm-facts»: đẩy cuối lúc T; lượt 30′ từ T+30′ tới T+240′ rồi facts tươi lại → `issue create` đúng 1 lần, ở lượt đầu
    tuổi > 90′ (T+120′); lượt T+150′..T+210′ không create; lượt tươi đầu đóng đúng issue ấy; thân mở đầu
    `canh-bao-khoa: dm-facts\n`, có `--label canh-bao`.
  - «AC-5 dm-s03»: cùng chuỗi với `connected: false`, `down_since` lùi dần.
  - «AC-5 kho không riêng tư» → `ma === 2`, không `issue create`.
  - «AC-6 route hỏng»: 401, 403, 500, hết giờ (máy chủ treo > `tranMs`), thân sai khuôn → mỗi ca đúng một `dm-doc-hong` mở,
    thân nêu mã (`401`, `403`, `500`, `het-gio`, `sai-khuon`), không mở/đóng `dm-facts`/`dm-s03`; lượt lành đóng nó.
  - «AC-6 không lộ token»: token thử `dm-thu-token-0123456789abcdef`; nối mọi stdout/stderr của lượt và mọi stdin/argv `gh`
    nhận → không chứa chuỗi token (cả ca route hỏng, cả ca gh hỏng).
  - Đối chứng: bản `chayLuot` bỏ bước `issue list` (tiêm cờ thử `_boDocMo`) → ca «đúng một issue» đỏ.
  - Kiểm tĩnh: import của `scripts/dead-man.mjs`, `scripts/lib/dead-man.mjs` chỉ `node:*`/tương đối.
- [ ] **Step 2: Chạy** `node --test scripts/dead-man.test.mjs` → đỏ.
- [ ] **Step 3: Cài**: thứ tự một lượt = đọc route (`fetch` + `AbortSignal.timeout(tranMs)`, mã khác 200 → `doc-hong:<mã>`,
  `docThan` ném → `doc-hong:sai-khuon`) → `gh repo view --json isPrivate` (false → `ma 2`) → `gh issue list --label canh-bao
  --state open --json number,body` → khoá ↦ số issue (dòng `^canh-bao-khoa: (\S+)$`) → nếu đọc route hỏng chỉ xử `dm-doc-hong`,
  ngược lại đóng `dm-doc-hong` và xử `dm-facts`/`dm-s03` theo `xet`: thuộc `do` ∖ `boQua` mà chưa mở → `gh issue create -R kho
  --label canh-bao --title … --body-file -`; không thuộc `do` mà đang mở → `gh issue close <n> -R kho --comment …`. Mỗi chuỗi in
  ra hay đưa vào `gh` qua `che(s, token)`. Log một dòng mỗi khoá: khoá · tuổi phút · việc.
- [ ] **Step 4: Chạy** lại → xanh.
- [ ] **Step 5: Commit** `feat(scripts): job dead-man mở và đóng issue (dead-man-ngoai-may)`.

### Task 5: Workflow `.github/workflows/dead-man.yml` (E5, AC-8)

**Files:**
- Create: `.github/workflows/dead-man.yml`
- Create: `scripts/dead-man-workflow.test.mjs`

- [ ] **Step 1: Viết test** đọc YAML bằng `js-yaml` (mượn `createRequire(app/package.json)` như `scripts/ci-test-local.mjs`);
  hàm `soat(doc) → string[]` trả lỗi có tên; ca gốc `soat(thật) deepEqual []`. Đột biến trên bản chép trong bộ nhớ, mỗi cái
  một ca đỏ gọi tên: thêm `pull_request`; thêm `pull_request_target`; chép `secrets.DEAD_MAN_TOKEN` sang bước khác; bỏ
  `permissions`; `toJSON(secrets)` ở bước khác; `secrets.OTHER` ở bước khác; `secrets: inherit` ở job. Biểu thức secrets tìm
  bằng regex `\bsecrets\b` trên chuỗi YAML của từng nút (trừ `env` của bước chạy `scripts/dead-man.mjs`).
- [ ] **Step 2: Chạy** `node --test scripts/dead-man-workflow.test.mjs` → đỏ (tệp chưa có).
- [ ] **Step 3: Viết workflow**: `actions/checkout@v4` (sparse không cần), `actions/setup-node@v4` node 22, bước
  `node scripts/dead-man.mjs` với `env: { DEAD_MAN_TOKEN: ${{ secrets.DEAD_MAN_TOKEN }}, GH_TOKEN: ${{ secrets.COORD_ISSUE_TOKEN }} }`;
  `concurrency: { group: dead-man, cancel-in-progress: false }`.
- [ ] **Step 4: Chạy** lại → xanh.
- [ ] **Step 5: Commit** `ci: workflow dead-man 30 phút (dead-man-ngoai-may)`.

### Task 6: Probe phát lại log thật (E4, AC-7)

**Files:**
- Create: `_acceptance/dead-man-ngoai-may/probes/phat-lai.mjs`

**Interfaces:**
- Consumes: `docTinHieu` (VH1), `parseLog` (Task 1), `xet`, `NGUONG_DM` (Task 2).
- Đường log: `DM_LOG_SYNC` (mặc định `<checkout chính>/pipeline/logs/cloud-sync.log`), `DM_LOG_HB` (mặc định
  `~/.openclaw/logs/oneinvest-zalo-pipe.log`). Chỉ đọc tệp.

- [ ] **Step 1: Viết probe**: lọc một lần dòng heartbeat của log pipe vào tệp tạm (log 65 MB); mỗi lượt 30′ gọi
  `docTinHieu({ heartbeat, cloudSync }, { bayGio, duoiByte: Infinity, docAiCalls: null })` lấy `factsCuoi`, và `parseLog`
  trên dòng heartbeat ≤ giờ lượt lấy `connected`, `downSince`; dựng thân như route; mô phỏng tập issue mở; chạy `xet`.
  In: bảng khoảng đẩy (max theo mốc bắt đầu và theo mốc đẩy), bảng giờ mở/đóng. Kiểm và thoát 1 gọi tên khi: tuần
  24/11–01/12 có `dm-facts` hay `dm-s03`; 23/11 không đúng 1 `dm-facts` mở sau 12:51Z và đóng sau lần đẩy lại; số `dm-s03`
  (facts ép tươi, toàn log) khác số chuỗi DOWN ≥ 61′ đếm bằng `chuoiDownTu` (phải > 0); một `down_since` lệch > 1′ so dòng
  DOWN đầu; tự kiểm (đối chứng dương): ngưỡng 60′ trên 28/11–05/12 phải ra ≥ 1 `dm-facts`, không thì thoát 1 «phát lại không đọc khoảng đẩy»; log vắng hay không phủ cửa sổ. In thêm «chuỗi lưới không thấy».
- [ ] **Step 2: Chạy** `node _acceptance/dead-man-ngoai-may/probes/phat-lai.mjs` trên Mac mini (chỉ đọc tệp, không DB) → thoát 0.
- [ ] **Step 3: Commit** `test(acceptance): probe phát lại log thật (dead-man-ngoai-may)`.

### Task 7: Lời người chạy sau gộp (E6, AC-9) và sổ

**Files:**
- Modify: `docs/superpowers/specs/2026-12-05-dead-man-ngoai-may-design.md` (mục «Ai làm gì sau gộp»)
- Modify: `docs/ops/runtime-map.md` (mục dead-man mới)
- Modify: `docs/ROADMAP.md` §2 as-built + §4

- [ ] **Step 1:** Viết năm việc, mỗi việc lệnh hoặc đường bấm cụ thể: cấp token đọc
  (`node scripts/cap-token-may.mjs --name dead-man-gha --scope ops:dead-man --qua-mgmt | gh secret set DEAD_MAN_TOKEN -R phanlemanh/onehub-invest`
  — Mạnh gõ, token không hiện); tạo fine-grained token (Settings → Developer settings → Fine-grained tokens → Only select
  repositories: `onehub-coord` → Issues: Read and write) rồi `gh secret set COORD_ISSUE_TOKEN -R phanlemanh/onehub-invest`
  (dán vào lời nhắc ẩn); bật `gh variable set DEAD_MAN_BAT -b 1 -R phanlemanh/onehub-invest`; chạy tay
  `gh workflow run dead-man.yml -R phanlemanh/onehub-invest` rồi `gh run list --workflow dead-man.yml -L 1`; gỡ: `DEAD_MAN_BAT=0`,
  `node scripts/cap-token-may.mjs --thu-hoi dead-man-gha --qua-mgmt`, thu hồi fine-grained token, `gh secret delete` hai secret.
  Kiểm `cap-token-may.mjs --qua-mgmt` in token ĐÚNG một dòng ra stdout (lời nhắn ra stderr) để ống `gh secret set` nhận sạch.
- [ ] **Step 2: Commit** `docs: dead-man sau gộp và runtime-map (dead-man-ngoai-may)`.

## Thứ tự và độc lập

Task 1, 2, 5 độc lập; 3 cần 1; 4 cần 2 và tệp fixture của 3; 6 cần 1, 2; 7 sau cùng. Thực thi tuần tự trong phiên (Native):
bảy task nhỏ, giao diện chung ít, cùng một người viết giữ khớp tên tốt hơn bảy tác tử.

## Chấm S4

**E4 chạy trên Mac mini, phần còn lại trên M5** (GS phán 08/12). Lượt ghim trên M5 theo cổng tải chạy mọi suite và mọi eval trừ
E4. E4 chạy một lần trên Mac mini bằng đúng lệnh trong `evals.yaml` (chỉ đọc tệp, không DB, không cần s4), đường log mặc định của
máy thu (`DM_LOG_SYNC`, `DM_LOG_HB` để trống); bằng chứng ghi host, sha cây và giờ máy. KHÔNG chép log sang M5: lời Mạnh 26/11
sửa luật 6 chỉ phủ DB máy thu, và `~/.openclaw/logs/oneinvest-zalo-pipe.log` có thể mang định danh tài khoản thu (tầng A).
Hook `chan-s4` chặn lượt E4 thì nhắn GS một dòng, không đi vòng.
